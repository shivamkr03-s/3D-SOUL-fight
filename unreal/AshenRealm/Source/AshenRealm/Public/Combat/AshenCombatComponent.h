#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "Combat/AshenCombatTypes.h"
#include "AshenCombatComponent.generated.h"

class UAnimMontage;
class UMeshComponent;

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnAshenCombatStateChanged, EAshenCombatState, OldState, EAshenCombatState, NewState);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnAshenStaminaChanged, float, CurrentStamina, float, MaxStamina);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_FourParams(FOnAshenMeleeHitLanded, AActor*, HitActor, FVector, ImpactPoint, float, Damage, float, PoiseDamage);

UCLASS(ClassGroup = (AshenCombat), meta = (BlueprintSpawnableComponent))
class ASHENREALM_API UAshenCombatComponent : public UActorComponent
{
	GENERATED_BODY()

public:
	UAshenCombatComponent();

	virtual void BeginPlay() override;
	virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void SetWeaponMesh(UMeshComponent* InWeaponMesh);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void QueueInput(EAshenQueuedInput Input, float BufferWindowSeconds = 0.25f);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void SetHoldingBlock(bool bHolding);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void TriggerHurt(float StunDuration = 0.24f);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void TriggerDead();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void ResetCombatState();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat")
	void DrainBlockStamina(float Amount);

	// Animation Notify entry points
	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void BeginWeaponTrace(const FAshenHitNotifyData& NotifyData);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void EndWeaponTrace();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void SetInvulnerable(bool bEnabled);

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void OpenComboWindow();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void CloseComboWindow();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Combat|Notifies")
	void NotifyActionEnded();

	// Queries
	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	EAshenCombatState GetCombatState() const { return CurrentState; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	float GetStamina() const { return CurrentStamina; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	float GetMaxStamina() const { return StaminaConfig.MaxStamina; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	bool IsInvulnerable() const { return bInvulnerable; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	bool CanSpendStamina() const;

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	int32 GetComboStep() const { return ComboStep; }

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Combat|Events")
	FOnAshenCombatStateChanged OnCombatStateChanged;

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Combat|Events")
	FOnAshenStaminaChanged OnStaminaChanged;

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Combat|Events")
	FOnAshenMeleeHitLanded OnMeleeHitLanded;

protected:
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Config")
	FAshenStaminaConfig StaminaConfig;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Config")
	float BaseAttackDamage = 48.f;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Config")
	float BasePoiseDamage = 22.f;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Combos")
	TArray<FAshenComboStep> LightComboSteps;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Combos")
	TArray<FAshenComboStep> HeavyComboSteps;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Montages")
	TObjectPtr<UAnimMontage> DodgeRollMontage = nullptr;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Montages")
	TObjectPtr<UAnimMontage> ParryMontage = nullptr;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Trace")
	TEnumAsByte<ECollisionChannel> HitTraceChannel = ECC_Pawn;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat|Trace")
	bool bDrawDebugTrace = false;

private:
	void SetState(EAshenCombatState NewState);
	bool SpendStamina(float Amount, bool bHeavyDelay);
	bool TryConsumeQueuedInput();
	bool ExecuteComboStep(const TArray<FAshenComboStep>& ComboArray, int32 StepIndex, bool bHeavy);
	bool ExecuteDodgeRoll();
	bool ExecuteParry();
	void PerformSweptWeaponTrace();
	void PlayActionMontage(UAnimMontage* Montage);

	UPROPERTY(Transient)
	TObjectPtr<UMeshComponent> WeaponMesh = nullptr;

	UPROPERTY(Transient)
	TSet<TWeakObjectPtr<AActor>> HitActorsThisSwing;

	EAshenCombatState CurrentState = EAshenCombatState::Idle;
	EAshenQueuedInput QueuedInput = EAshenQueuedInput::None;
	float QueueTimer = 0.f;
	float ComboResetTimer = 0.f;
	int32 ComboStep = 0;
	bool bLastAttackWasHeavy = false;
	bool bHoldingBlock = false;

	float CurrentStamina = 160.f;
	float StaminaRegenDelay = 0.f;
	bool bExhaustedLockout = false;

	bool bInvulnerable = false;
	bool bComboWindowOpen = false;
	bool bWeaponTraceActive = false;
	FAshenHitNotifyData ActiveTraceData;
	FVector PreviousTipLocation = FVector::ZeroVector;
	bool bHasPreviousTip = false;
	float HurtTimerRemaining = 0.f;
};
