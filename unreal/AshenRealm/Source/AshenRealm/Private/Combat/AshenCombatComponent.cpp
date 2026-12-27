#include "Combat/AshenCombatComponent.h"
#include "Animation/AnimInstance.h"
#include "Components/MeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "DrawDebugHelpers.h"
#include "Engine/DamageEvents.h"
#include "Engine/World.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"

UAshenCombatComponent::UAshenCombatComponent()
{
	PrimaryComponentTick.bCanEverTick = true;

	// Default 3-hit light combo specs (montages assigned in BP child or DataAsset)
	LightComboSteps.SetNum(3);
	LightComboSteps[0].StaminaCost = 16.f;
	LightComboSteps[0].DamageMultiplier = 1.0f;
	LightComboSteps[0].PoiseMultiplier = 1.0f;
	LightComboSteps[0].LungeImpulse = 240.f;

	LightComboSteps[1].StaminaCost = 16.f;
	LightComboSteps[1].DamageMultiplier = 1.16f;
	LightComboSteps[1].PoiseMultiplier = 1.0f;
	LightComboSteps[1].LungeImpulse = 255.f;

	LightComboSteps[2].StaminaCost = 19.f;
	LightComboSteps[2].DamageMultiplier = 1.42f;
	LightComboSteps[2].PoiseMultiplier = 1.45f;
	LightComboSteps[2].LungeImpulse = 360.f;

	// Default 2-hit heavy combo specs (step 2 also reachable from light combo step >= 2)
	HeavyComboSteps.SetNum(2);
	HeavyComboSteps[0].StaminaCost = 28.f;
	HeavyComboSteps[0].DamageMultiplier = 1.58f;
	HeavyComboSteps[0].PoiseMultiplier = 1.85f;
	HeavyComboSteps[0].TraceRadius = 32.f;
	HeavyComboSteps[0].LungeImpulse = 400.f;

	HeavyComboSteps[1].StaminaCost = 32.f;
	HeavyComboSteps[1].DamageMultiplier = 1.95f;
	HeavyComboSteps[1].PoiseMultiplier = 2.3f;
	HeavyComboSteps[1].TraceRadius = 36.f;
	HeavyComboSteps[1].LungeImpulse = 480.f;
}

void UAshenCombatComponent::BeginPlay()
{
	Super::BeginPlay();
	CurrentStamina = StaminaConfig.MaxStamina;
	OnStaminaChanged.Broadcast(CurrentStamina, StaminaConfig.MaxStamina);
}

void UAshenCombatComponent::SetWeaponMesh(UMeshComponent* InWeaponMesh)
{
	WeaponMesh = InWeaponMesh;
}

void UAshenCombatComponent::QueueInput(EAshenQueuedInput Input, float BufferWindowSeconds)
{
	if (CurrentState == EAshenCombatState::Dead || Input == EAshenQueuedInput::None)
	{
		return;
	}
	QueuedInput = Input;
	QueueTimer = BufferWindowSeconds;
}

void UAshenCombatComponent::SetHoldingBlock(bool bHolding)
{
	bHoldingBlock = bHolding;
}

void UAshenCombatComponent::TriggerHurt(float StunDuration)
{
	if (CurrentState == EAshenCombatState::Dead)
	{
		return;
	}
	EndWeaponTrace();
	SetInvulnerable(false);
	bComboWindowOpen = false;
	HurtTimerRemaining = FMath::Max(0.05f, StunDuration);
	SetState(EAshenCombatState::Hurt);
}

void UAshenCombatComponent::TriggerDead()
{
	EndWeaponTrace();
	SetInvulnerable(false);
	bComboWindowOpen = false;
	QueuedInput = EAshenQueuedInput::None;
	SetState(EAshenCombatState::Dead);
}

void UAshenCombatComponent::ResetCombatState()
{
	EndWeaponTrace();
	SetInvulnerable(false);
	bComboWindowOpen = false;
	QueuedInput = EAshenQueuedInput::None;
	QueueTimer = 0.f;
	ComboResetTimer = 0.f;
	ComboStep = 0;
	bLastAttackWasHeavy = false;
	bExhaustedLockout = false;
	StaminaRegenDelay = 0.f;
	CurrentStamina = StaminaConfig.MaxStamina;
	SetState(EAshenCombatState::Idle);
	OnStaminaChanged.Broadcast(CurrentStamina, StaminaConfig.MaxStamina);
}

void UAshenCombatComponent::DrainBlockStamina(float Amount)
{
	const float Previous = CurrentStamina;
	CurrentStamina = FMath::Max(0.f, CurrentStamina - FMath::Max(0.f, Amount));
	StaminaRegenDelay = StaminaConfig.HeavyRegenDelaySeconds;
	if (CurrentStamina <= KINDA_SMALL_NUMBER)
	{
		bExhaustedLockout = true;
	}
	if (!FMath::IsNearlyEqual(Previous, CurrentStamina))
	{
		OnStaminaChanged.Broadcast(CurrentStamina, StaminaConfig.MaxStamina);
	}
}

void UAshenCombatComponent::BeginWeaponTrace(const FAshenHitNotifyData& NotifyData)
{
	ActiveTraceData = NotifyData;
	HitActorsThisSwing.Reset();
	bWeaponTraceActive = true;
	bHasPreviousTip = false;
}

void UAshenCombatComponent::EndWeaponTrace()
{
	bWeaponTraceActive = false;
	bHasPreviousTip = false;
}

void UAshenCombatComponent::SetInvulnerable(bool bEnabled)
{
	bInvulnerable = bEnabled;
}

void UAshenCombatComponent::OpenComboWindow()
{
	bComboWindowOpen = true;
	TryConsumeQueuedInput();
}

void UAshenCombatComponent::CloseComboWindow()
{
	bComboWindowOpen = false;
}

void UAshenCombatComponent::NotifyActionEnded()
{
	if (CurrentState == EAshenCombatState::Dead)
	{
		return;
	}
	EndWeaponTrace();
	SetInvulnerable(false);
	bComboWindowOpen = false;
	SetState(bHoldingBlock && CanSpendStamina() ? EAshenCombatState::Block : EAshenCombatState::Idle);
}

bool UAshenCombatComponent::CanSpendStamina() const
{
	return !bExhaustedLockout && CurrentStamina > 1.f;
}

void UAshenCombatComponent::TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction)
{
	Super::TickComponent(DeltaTime, TickType, ThisTickFunction);

	if (CurrentState == EAshenCombatState::Dead)
	{
		return;
	}

	if (QueueTimer > 0.f)
	{
		QueueTimer = FMath::Max(0.f, QueueTimer - DeltaTime);
		if (QueueTimer == 0.f)
		{
			QueuedInput = EAshenQueuedInput::None;
		}
	}

	if (ComboResetTimer > 0.f && (CurrentState == EAshenCombatState::Idle || CurrentState == EAshenCombatState::Block))
	{
		ComboResetTimer = FMath::Max(0.f, ComboResetTimer - DeltaTime);
		if (ComboResetTimer == 0.f)
		{
			ComboStep = 0;
			bLastAttackWasHeavy = false;
		}
	}

	// Stamina regeneration with exhaustion lockout recovery threshold
	if (StaminaRegenDelay > 0.f)
	{
		StaminaRegenDelay = FMath::Max(0.f, StaminaRegenDelay - DeltaTime);
	}
	else if (CurrentState == EAshenCombatState::Idle || CurrentState == EAshenCombatState::Block)
	{
		const float Previous = CurrentStamina;
		const float Rate = (CurrentState == EAshenCombatState::Block)
			? StaminaConfig.RegenRatePerSecond * StaminaConfig.BlockRegenMultiplier
			: StaminaConfig.RegenRatePerSecond;
		CurrentStamina = FMath::Min(StaminaConfig.MaxStamina, CurrentStamina + Rate * DeltaTime);

		if (bExhaustedLockout && CurrentStamina >= StaminaConfig.MaxStamina * StaminaConfig.ExhaustedRecoveryRatio)
		{
			bExhaustedLockout = false;
		}

		if (!FMath::IsNearlyEqual(Previous, CurrentStamina))
		{
			OnStaminaChanged.Broadcast(CurrentStamina, StaminaConfig.MaxStamina);
		}
	}

	if (CurrentState == EAshenCombatState::Hurt)
	{
		HurtTimerRemaining -= DeltaTime;
		if (HurtTimerRemaining <= 0.f)
		{
			NotifyActionEnded();
		}
		return;
	}

	if (CurrentState == EAshenCombatState::Idle || CurrentState == EAshenCombatState::Block)
	{
		if (!TryConsumeQueuedInput())
		{
			SetState(bHoldingBlock && CanSpendStamina() ? EAshenCombatState::Block : EAshenCombatState::Idle);
		}
	}
	else if (bComboWindowOpen && QueuedInput != EAshenQueuedInput::None)
	{
		TryConsumeQueuedInput();
	}

	if (bWeaponTraceActive)
	{
		PerformSweptWeaponTrace();
	}
}

void UAshenCombatComponent::SetState(EAshenCombatState NewState)
{
	if (CurrentState != NewState)
	{
		const EAshenCombatState OldState = CurrentState;
		CurrentState = NewState;
		OnCombatStateChanged.Broadcast(OldState, NewState);
	}
}

bool UAshenCombatComponent::SpendStamina(float Amount, bool bHeavyDelay)
{
	if (!CanSpendStamina())
	{
		return false;
	}
	const float Previous = CurrentStamina;
	CurrentStamina = FMath::Max(0.f, CurrentStamina - FMath::Max(0.f, Amount));
	StaminaRegenDelay = bHeavyDelay ? StaminaConfig.HeavyRegenDelaySeconds : StaminaConfig.RegenDelaySeconds;
	if (CurrentStamina <= KINDA_SMALL_NUMBER)
	{
		bExhaustedLockout = true;
	}
	if (!FMath::IsNearlyEqual(Previous, CurrentStamina))
	{
		OnStaminaChanged.Broadcast(CurrentStamina, StaminaConfig.MaxStamina);
	}
	return true;
}

bool UAshenCombatComponent::TryConsumeQueuedInput()
{
	if (QueuedInput == EAshenQueuedInput::None)
	{
		return false;
	}

	bool bStarted = false;
	switch (QueuedInput)
	{
	case EAshenQueuedInput::Dodge:
		bStarted = ExecuteDodgeRoll();
		break;
	case EAshenQueuedInput::Parry:
		bStarted = ExecuteParry();
		break;
	case EAshenQueuedInput::LightAttack:
	{
		const int32 NextStep = ((CurrentState == EAshenCombatState::LightAttack || ComboResetTimer > 0.f) && !bLastAttackWasHeavy)
			? ((ComboStep % FMath::Max(1, LightComboSteps.Num())) + 1)
			: 1;
		bStarted = ExecuteComboStep(LightComboSteps, NextStep - 1, false);
		break;
	}
	case EAshenQueuedInput::HeavyAttack:
	{
		const bool bCanChainFinisher =
			((bLastAttackWasHeavy && ComboStep == 1) || (!bLastAttackWasHeavy && ComboStep >= 2)) && ComboResetTimer > 0.f;
		const int32 NextStep = (bCanChainFinisher && HeavyComboSteps.Num() > 1) ? 2 : 1;
		bStarted = ExecuteComboStep(HeavyComboSteps, NextStep - 1, true);
		break;
	}
	default:
		break;
	}

	if (bStarted)
	{
		QueuedInput = EAshenQueuedInput::None;
		QueueTimer = 0.f;
	}
	return bStarted;
}

bool UAshenCombatComponent::ExecuteComboStep(const TArray<FAshenComboStep>& ComboArray, int32 StepIndex, bool bHeavy)
{
	if (!ComboArray.IsValidIndex(StepIndex))
	{
		return false;
	}

	const FAshenComboStep& Step = ComboArray[StepIndex];
	if (!SpendStamina(Step.StaminaCost, bHeavy))
	{
		return false;
	}

	ComboStep = StepIndex + 1;
	bLastAttackWasHeavy = bHeavy;
	ComboResetTimer = 0.9f;
	bComboWindowOpen = false;
	EndWeaponTrace();
	SetInvulnerable(false);

	ActiveTraceData.BaseSocketName = Step.BaseSocketName;
	ActiveTraceData.TipSocketName = Step.TipSocketName;
	ActiveTraceData.TraceRadius = Step.TraceRadius;
	ActiveTraceData.DamageMultiplier = Step.DamageMultiplier;
	ActiveTraceData.PoiseMultiplier = Step.PoiseMultiplier;

	SetState(bHeavy ? EAshenCombatState::HeavyAttack : EAshenCombatState::LightAttack);

	if (ACharacter* OwnerChar = Cast<ACharacter>(GetOwner()))
	{
		const FVector Forward = OwnerChar->GetActorForwardVector();
		OwnerChar->LaunchCharacter(Forward * Step.LungeImpulse, true, false);
	}

	PlayActionMontage(Step.Montage);
	return true;
}

bool UAshenCombatComponent::ExecuteDodgeRoll()
{
	if (!SpendStamina(StaminaConfig.DodgeCost, false))
	{
		return false;
	}

	EndWeaponTrace();
	bComboWindowOpen = false;
	SetState(EAshenCombatState::Dodge);

	if (ACharacter* OwnerChar = Cast<ACharacter>(GetOwner()))
	{
		FVector RollDir = OwnerChar->GetLastMovementInputVector();
		if (RollDir.IsNearlyZero())
		{
			RollDir = OwnerChar->GetActorForwardVector();
		}
		RollDir.Z = 0.f;
		RollDir.Normalize();
		OwnerChar->SetActorRotation(RollDir.Rotation());
		OwnerChar->LaunchCharacter(RollDir * 680.f, true, false);
	}

	PlayActionMontage(DodgeRollMontage);
	return true;
}

bool UAshenCombatComponent::ExecuteParry()
{
	if (!SpendStamina(StaminaConfig.ParryCost, false))
	{
		return false;
	}

	EndWeaponTrace();
	bComboWindowOpen = false;
	SetState(EAshenCombatState::Parry);
	PlayActionMontage(ParryMontage);
	return true;
}

void UAshenCombatComponent::PerformSweptWeaponTrace()
{
	AActor* OwnerActor = GetOwner();
	UWorld* World = GetWorld();
	if (!OwnerActor || !World)
	{
		return;
	}

	FVector BaseLoc = OwnerActor->GetActorLocation() + FVector(0.f, 0.f, 100.f);
	FVector TipLoc = BaseLoc + OwnerActor->GetActorForwardVector() * 140.f;

	if (WeaponMesh && WeaponMesh->DoesSocketExist(ActiveTraceData.BaseSocketName) && WeaponMesh->DoesSocketExist(ActiveTraceData.TipSocketName))
	{
		BaseLoc = WeaponMesh->GetSocketLocation(ActiveTraceData.BaseSocketName);
		TipLoc = WeaponMesh->GetSocketLocation(ActiveTraceData.TipSocketName);
	}

	FCollisionQueryParams QueryParams(SCENE_QUERY_STAT(AshenWeaponSweep), false, OwnerActor);
	TArray<FHitResult> HitResults;
	const FCollisionShape SphereShape = FCollisionShape::MakeSphere(ActiveTraceData.TraceRadius);

	// Primary blade socket-to-tip swept trace
	World->SweepMultiByChannel(HitResults, BaseLoc, TipLoc, FQuat::Identity, HitTraceChannel, SphereShape, QueryParams);

	// Sub-step tip sweep across frames to eliminate fast-swing tunneling
	if (bHasPreviousTip)
	{
		TArray<FHitResult> TipSweepHits;
		World->SweepMultiByChannel(TipSweepHits, PreviousTipLocation, TipLoc, FQuat::Identity, HitTraceChannel, SphereShape, QueryParams);
		HitResults.Append(TipSweepHits);
	}

	if (bDrawDebugTrace)
	{
		DrawDebugLine(World, BaseLoc, TipLoc, FColor::Orange, false, 0.12f, 0, 2.f);
		DrawDebugSphere(World, TipLoc, ActiveTraceData.TraceRadius, 8, FColor::Yellow, false, 0.12f);
	}

	const float FinalDamage = BaseAttackDamage * ActiveTraceData.DamageMultiplier;
	const float FinalPoise = BasePoiseDamage * ActiveTraceData.PoiseMultiplier;

	for (const FHitResult& Hit : HitResults)
	{
		AActor* HitActor = Hit.GetActor();
		if (!HitActor || HitActor == OwnerActor || HitActorsThisSwing.Contains(HitActor))
		{
			continue;
		}
		HitActorsThisSwing.Add(HitActor);

		FPointDamageEvent DamageEvent(FinalDamage, Hit, (TipLoc - BaseLoc).GetSafeNormal(), nullptr);
		HitActor->TakeDamage(FinalDamage, DamageEvent, OwnerActor->GetInstigatorController(), OwnerActor);
		OnMeleeHitLanded.Broadcast(HitActor, Hit.ImpactPoint, FinalDamage, FinalPoise);
	}

	PreviousTipLocation = TipLoc;
	bHasPreviousTip = true;
}

void UAshenCombatComponent::PlayActionMontage(UAnimMontage* Montage)
{
	if (!Montage)
	{
		return;
	}
	if (const ACharacter* OwnerChar = Cast<ACharacter>(GetOwner()))
	{
		if (USkeletalMeshComponent* Mesh = OwnerChar->GetMesh())
		{
			if (UAnimInstance* AnimInstance = Mesh->GetAnimInstance())
			{
				AnimInstance->Montage_Play(Montage);
			}
		}
	}
}
