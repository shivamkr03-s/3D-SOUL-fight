#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "InputActionValue.h"
#include "AshenPlayerCharacter.generated.h"

class UAshenCombatComponent;
class UAshenInputConfig;
class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;

UCLASS()
class ASHENREALM_API AAshenPlayerCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	AAshenPlayerCharacter();

	virtual void BeginPlay() override;
	virtual void PawnClientRestart() override;
	virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
	virtual float TakeDamage(float DamageAmount, struct FDamageEvent const& DamageEvent, class AController* EventInstigator, AActor* DamageCauser) override;

	UFUNCTION(BlueprintCallable, Category = "Ashen|Health")
	void ResetAfterRespawn();

	UFUNCTION(BlueprintPure, Category = "Ashen|Combat")
	UAshenCombatComponent* GetCombatComponent() const { return CombatComponent; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Health")
	float GetCurrentHealth() const { return CurrentHealth; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Health")
	float GetMaxHealth() const { return MaxHealth; }

protected:
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Camera")
	TObjectPtr<USpringArmComponent> CameraBoom;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Camera")
	TObjectPtr<UCameraComponent> FollowCamera;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Combat")
	TObjectPtr<UAshenCombatComponent> CombatComponent;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Equipment")
	TObjectPtr<UStaticMeshComponent> EquippedWeaponMesh;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Equipment")
	FName WeaponAttachSocketName = TEXT("hand_r_weapon");

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Input")
	TObjectPtr<UAshenInputConfig> InputConfig;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Health")
	float MaxHealth = 320.f;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Health")
	float CurrentHealth = 320.f;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Input")
	float LookSensitivity = 0.85f;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|Combat")
	float BlockDamageMultiplier = 0.25f;

private:
	void EnsureInputConfig();
	void RegisterInputMappingContext();

	void HandleMove(const FInputActionValue& Value);
	void HandleLook(const FInputActionValue& Value);
	void HandleDodge(const FInputActionValue& Value);
	void HandleLightAttack(const FInputActionValue& Value);
	void HandleHeavyAttack(const FInputActionValue& Value);
	void HandleParry(const FInputActionValue& Value);
	void HandleBlockStarted(const FInputActionValue& Value);
	void HandleBlockCompleted(const FInputActionValue& Value);
	void HandleLockOn(const FInputActionValue& Value);
	void HandleHeal(const FInputActionValue& Value);
	void HandleCastSpell(const FInputActionValue& Value);
	void HandleInteract(const FInputActionValue& Value);
	void HandlePause(const FInputActionValue& Value);

	UPROPERTY(Transient)
	TObjectPtr<UAshenInputConfig> ActiveRuntimeInputConfig = nullptr;
};
