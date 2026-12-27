#pragma once

#include "CoreMinimal.h"
#include "Animation/AnimMontage.h"
#include "AshenCombatTypes.generated.h"

UENUM(BlueprintType)
enum class EAshenCombatState : uint8
{
	Idle        UMETA(DisplayName = "Idle"),
	LightAttack UMETA(DisplayName = "Light Attack"),
	HeavyAttack UMETA(DisplayName = "Heavy Attack"),
	Dodge       UMETA(DisplayName = "Dodge Roll"),
	Parry       UMETA(DisplayName = "Parry"),
	Block       UMETA(DisplayName = "Block"),
	Hurt        UMETA(DisplayName = "Hurt"),
	Dead        UMETA(DisplayName = "Dead")
};

UENUM(BlueprintType)
enum class EAshenQueuedInput : uint8
{
	None        UMETA(DisplayName = "None"),
	LightAttack UMETA(DisplayName = "Light Attack"),
	HeavyAttack UMETA(DisplayName = "Heavy Attack"),
	Dodge       UMETA(DisplayName = "Dodge Roll"),
	Parry       UMETA(DisplayName = "Parry")
};

USTRUCT(BlueprintType)
struct FAshenStaminaConfig
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float MaxStamina = 160.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float RegenRatePerSecond = 40.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float BlockRegenMultiplier = 0.32f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float RegenDelaySeconds = 0.52f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float HeavyRegenDelaySeconds = 0.68f;

	/** Fraction of max stamina required to exit exhaustion lockout. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina", meta = (ClampMin = "0.05", ClampMax = "0.6"))
	float ExhaustedRecoveryRatio = 0.2f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float DodgeCost = 20.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float ParryCost = 12.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stamina")
	float BlockHitDrain = 16.f;
};

USTRUCT(BlueprintType)
struct FAshenComboStep
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	TObjectPtr<UAnimMontage> Montage = nullptr;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	float StaminaCost = 18.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	float DamageMultiplier = 1.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	float PoiseMultiplier = 1.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	float TraceRadius = 26.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	float LungeImpulse = 260.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	FName BaseSocketName = TEXT("weapon_base");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combo")
	FName TipSocketName = TEXT("weapon_tip");
};

USTRUCT(BlueprintType)
struct FAshenHitNotifyData
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HitTrace")
	FName BaseSocketName = TEXT("weapon_base");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HitTrace")
	FName TipSocketName = TEXT("weapon_tip");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HitTrace")
	float TraceRadius = 26.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HitTrace")
	float DamageMultiplier = 1.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "HitTrace")
	float PoiseMultiplier = 1.0f;
};
