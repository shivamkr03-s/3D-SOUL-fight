#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameStateBase.h"
#include "AshenGameState.generated.h"

UENUM(BlueprintType)
enum class EAshenBiome : uint8
{
	ForgottenKingdom UMETA(DisplayName = "Forgotten Kingdom"),
	InfernalForge    UMETA(DisplayName = "Infernal Forge"),
	WhisperingForest UMETA(DisplayName = "Whispering Forest"),
	FrozenKingdom    UMETA(DisplayName = "Frozen Kingdom"),
	AbyssalCoast     UMETA(DisplayName = "Abyssal Coast")
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAshenBiomeChanged, EAshenBiome, NewBiome);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnAshenBossChanged, FName, BossId, bool, bIsActive);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAshenShardsChanged, int32, NewShardCount);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAshenEclipseChanged, bool, bEclipseActive);

UCLASS()
class ASHENREALM_API AAshenGameState : public AGameStateBase
{
	GENERATED_BODY()

public:
	AAshenGameState();

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void SetCurrentBiome(EAshenBiome NewBiome);

	UFUNCTION(BlueprintPure, Category = "Ashen|World")
	EAshenBiome GetCurrentBiome() const { return CurrentBiome; }

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void SetActiveBoss(FName BossId, const FText& BossDisplayName);

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void ClearActiveBoss();

	UFUNCTION(BlueprintCallable, Category = "Ashen|Progression")
	void RegisterBossDefeated(FName BossId, int32 ShardReward);

	UFUNCTION(BlueprintPure, Category = "Ashen|Progression")
	bool IsBossDefeated(FName BossId) const { return DefeatedBossIds.Contains(BossId); }

	UFUNCTION(BlueprintCallable, Category = "Ashen|Progression")
	void AddShards(int32 Amount);

	UFUNCTION(BlueprintPure, Category = "Ashen|Progression")
	int32 GetTotalShards() const { return TotalShards; }

	UFUNCTION(BlueprintCallable, Category = "Ashen|Progression")
	void IncrementDeathCount() { DeathCount++; }

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void SetEclipsePhaseActive(bool bActive);

	UFUNCTION(BlueprintPure, Category = "Ashen|World")
	bool IsEclipsePhaseActive() const { return bEclipsePhaseActive; }

	UFUNCTION(BlueprintCallable, Category = "Ashen|Checkpoints")
	void SetLastBonfireTransform(const FVector& Location, const FRotator& Rotation);

	UFUNCTION(BlueprintPure, Category = "Ashen|Checkpoints")
	FVector GetLastBonfireLocation() const { return LastBonfireLocation; }

	UFUNCTION(BlueprintPure, Category = "Ashen|Checkpoints")
	FRotator GetLastBonfireRotation() const { return LastBonfireRotation; }

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Events")
	FOnAshenBiomeChanged OnBiomeChanged;

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Events")
	FOnAshenBossChanged OnBossChanged;

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Events")
	FOnAshenShardsChanged OnShardsChanged;

	UPROPERTY(BlueprintAssignable, Category = "Ashen|Events")
	FOnAshenEclipseChanged OnEclipseChanged;

protected:
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|World")
	EAshenBiome CurrentBiome = EAshenBiome::ForgottenKingdom;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|World")
	FName ActiveBossId = NAME_None;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|World")
	FText ActiveBossName;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|World")
	bool bEclipsePhaseActive = false;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Progression")
	TSet<FName> DefeatedBossIds;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Progression")
	int32 TotalShards = 0;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Progression")
	int32 DeathCount = 0;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Checkpoints")
	FVector LastBonfireLocation = FVector::ZeroVector;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Ashen|Checkpoints")
	FRotator LastBonfireRotation = FRotator::ZeroRotator;
};
