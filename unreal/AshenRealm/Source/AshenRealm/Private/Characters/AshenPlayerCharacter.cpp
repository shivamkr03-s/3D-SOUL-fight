#include "Characters/AshenPlayerCharacter.h"
#include "Camera/CameraComponent.h"
#include "Combat/AshenCombatComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Core/AshenGameMode.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "Input/AshenInputConfig.h"

AAshenPlayerCharacter::AAshenPlayerCharacter()
{
	PrimaryActorTick.bCanEverTick = true;

	GetCapsuleComponent()->InitCapsuleSize(42.f, 96.f);

	bUseControllerRotationPitch = false;
	bUseControllerRotationYaw = false;
	bUseControllerRotationRoll = false;

	if (UCharacterMovementComponent* MoveComp = GetCharacterMovement())
	{
		MoveComp->bOrientRotationToMovement = true;
		MoveComp->RotationRate = FRotator(0.f, 540.f, 0.f);
		MoveComp->MaxWalkSpeed = 520.f;
		MoveComp->BrakingDecelerationWalking = 1800.f;
	}

	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(RootComponent);
	CameraBoom->TargetArmLength = 420.f;
	CameraBoom->SocketOffset = FVector(0.f, 35.f, 65.f);
	CameraBoom->bUsePawnControlRotation = true;
	CameraBoom->bEnableCameraLag = true;
	CameraBoom->CameraLagSpeed = 9.5f;

	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->bUsePawnControlRotation = false;

	EquippedWeaponMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("EquippedWeaponMesh"));
	EquippedWeaponMesh->SetupAttachment(GetMesh(), WeaponAttachSocketName);
	EquippedWeaponMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	CombatComponent = CreateDefaultSubobject<UAshenCombatComponent>(TEXT("CombatComponent"));
	CombatComponent->SetWeaponMesh(EquippedWeaponMesh);
}

void AAshenPlayerCharacter::BeginPlay()
{
	Super::BeginPlay();
	CurrentHealth = MaxHealth;
	CombatComponent->SetWeaponMesh(EquippedWeaponMesh);
	EnsureInputConfig();
	RegisterInputMappingContext();
}

void AAshenPlayerCharacter::PawnClientRestart()
{
	Super::PawnClientRestart();
	EnsureInputConfig();
	RegisterInputMappingContext();
}

void AAshenPlayerCharacter::EnsureInputConfig()
{
	if (!InputConfig && !ActiveRuntimeInputConfig)
	{
		ActiveRuntimeInputConfig = UAshenInputConfig::CreateDefaultRuntimeConfig(this);
	}
}

void AAshenPlayerCharacter::RegisterInputMappingContext()
{
	const UAshenInputConfig* Config = InputConfig ? InputConfig.Get() : ActiveRuntimeInputConfig.Get();
	if (!Config || !Config->DefaultMappingContext)
	{
		return;
	}

	if (const APlayerController* PC = Cast<APlayerController>(GetController()))
	{
		if (UEnhancedInputLocalPlayerSubsystem* Subsystem = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
		{
			Subsystem->RemoveMappingContext(Config->DefaultMappingContext);
			Subsystem->AddMappingContext(Config->DefaultMappingContext, 0);
		}
	}
}

void AAshenPlayerCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	EnsureInputConfig();

	const UAshenInputConfig* Config = InputConfig ? InputConfig.Get() : ActiveRuntimeInputConfig.Get();
	UEnhancedInputComponent* EIC = Cast<UEnhancedInputComponent>(PlayerInputComponent);
	if (!EIC || !Config)
	{
		return;
	}

	if (Config->MoveAction)
		EIC->BindAction(Config->MoveAction, ETriggerEvent::Triggered, this, &AAshenPlayerCharacter::HandleMove);
	if (Config->LookAction)
		EIC->BindAction(Config->LookAction, ETriggerEvent::Triggered, this, &AAshenPlayerCharacter::HandleLook);
	if (Config->DodgeAction)
		EIC->BindAction(Config->DodgeAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleDodge);
	if (Config->LightAttackAction)
		EIC->BindAction(Config->LightAttackAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleLightAttack);
	if (Config->HeavyAttackAction)
		EIC->BindAction(Config->HeavyAttackAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleHeavyAttack);
	if (Config->ParryAction)
		EIC->BindAction(Config->ParryAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleParry);
	if (Config->BlockAction)
	{
		EIC->BindAction(Config->BlockAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleBlockStarted);
		EIC->BindAction(Config->BlockAction, ETriggerEvent::Completed, this, &AAshenPlayerCharacter::HandleBlockCompleted);
	}
	if (Config->LockOnAction)
		EIC->BindAction(Config->LockOnAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleLockOn);
	if (Config->HealAction)
		EIC->BindAction(Config->HealAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleHeal);
	if (Config->CastSpellAction)
		EIC->BindAction(Config->CastSpellAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleCastSpell);
	if (Config->InteractAction)
		EIC->BindAction(Config->InteractAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandleInteract);
	if (Config->PauseAction)
		EIC->BindAction(Config->PauseAction, ETriggerEvent::Started, this, &AAshenPlayerCharacter::HandlePause);
}

float AAshenPlayerCharacter::TakeDamage(
	float DamageAmount,
	FDamageEvent const& DamageEvent,
	AController* EventInstigator,
	AActor* DamageCauser)
{
	if (!CombatComponent || CombatComponent->GetCombatState() == EAshenCombatState::Dead)
	{
		return 0.f;
	}

	// Notify-driven i-frames for dodge roll & parry
	if (CombatComponent->IsInvulnerable())
	{
		return 0.f;
	}

	float FinalDamage = DamageAmount;
	if (CombatComponent->GetCombatState() == EAshenCombatState::Block)
	{
		FinalDamage *= BlockDamageMultiplier;
		CombatComponent->DrainBlockStamina(16.f);
	}
	else
	{
		CombatComponent->TriggerHurt(0.24f);
	}

	CurrentHealth = FMath::Max(0.f, CurrentHealth - FinalDamage);
	if (CurrentHealth <= 0.f)
	{
		CombatComponent->TriggerDead();
		if (AAshenGameMode* GM = GetWorld() ? GetWorld()->GetAuthGameMode<AAshenGameMode>() : nullptr)
		{
			GM->HandlePlayerDeath(this);
		}
	}

	return FinalDamage;
}

void AAshenPlayerCharacter::ResetAfterRespawn()
{
	CurrentHealth = MaxHealth;
	if (CombatComponent)
	{
		CombatComponent->ResetCombatState();
	}
}

void AAshenPlayerCharacter::HandleMove(const FInputActionValue& Value)
{
	if (!Controller || !CombatComponent)
	{
		return;
	}
	const EAshenCombatState State = CombatComponent->GetCombatState();
	if (State != EAshenCombatState::Idle && State != EAshenCombatState::Block)
	{
		return;
	}

	const FVector2D MovementVector = Value.Get<FVector2D>();
	const FRotator YawRotation(0.f, Controller->GetControlRotation().Yaw, 0.f);
	const FVector ForwardDirection = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::X);
	const FVector RightDirection = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::Y);

	AddMovementInput(ForwardDirection, MovementVector.Y);
	AddMovementInput(RightDirection, MovementVector.X);
}

void AAshenPlayerCharacter::HandleLook(const FInputActionValue& Value)
{
	const FVector2D LookAxisVector = Value.Get<FVector2D>();
	AddControllerYawInput(LookAxisVector.X * LookSensitivity);
	AddControllerPitchInput(LookAxisVector.Y * LookSensitivity);
}

void AAshenPlayerCharacter::HandleDodge(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->QueueInput(EAshenQueuedInput::Dodge, 0.24f);
}

void AAshenPlayerCharacter::HandleLightAttack(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->QueueInput(EAshenQueuedInput::LightAttack, 0.26f);
}

void AAshenPlayerCharacter::HandleHeavyAttack(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->QueueInput(EAshenQueuedInput::HeavyAttack, 0.26f);
}

void AAshenPlayerCharacter::HandleParry(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->QueueInput(EAshenQueuedInput::Parry, 0.22f);
}

void AAshenPlayerCharacter::HandleBlockStarted(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->SetHoldingBlock(true);
}

void AAshenPlayerCharacter::HandleBlockCompleted(const FInputActionValue&)
{
	if (CombatComponent) CombatComponent->SetHoldingBlock(false);
}

void AAshenPlayerCharacter::HandleLockOn(const FInputActionValue&)
{
	// Hook for target lock-on component / spring-arm framing
}

void AAshenPlayerCharacter::HandleHeal(const FInputActionValue&)
{
	// Hook for estus/ember flask consumption montage
}

void AAshenPlayerCharacter::HandleCastSpell(const FInputActionValue&)
{
	// Hook for arcane spell casting ability component
}

void AAshenPlayerCharacter::HandleInteract(const FInputActionValue&)
{
	// Hook for bonfire & relic shrine interaction trace
}

void AAshenPlayerCharacter::HandlePause(const FInputActionValue&)
{
	// Hook for pause / sanctuary UI toggle
}
