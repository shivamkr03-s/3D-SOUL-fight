#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "AshenGameMode.generated.h"

class AAshenGameState;
class AAshenPlayerCharacter;

UCLASS()
class ASHENREALM_API AAshenGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AAshenGameMode();

	virtual void BeginPlay() override;

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void NotifyBossEncounterStarted(FName BossId, const FText& BossDisplayName);

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void NotifyBossDefeated(FName BossId, int32 ShardReward);

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void HandlePlayerDeath(AAshenPlayerCharacter* PlayerCharacter);

	UFUNCTION(BlueprintCallable, Category = "Ashen|World")
	void RespawnAtActiveBonfire(AAshenPlayerCharacter* PlayerCharacter);

protected:
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Ashen|World")
	float RespawnDelaySeconds = 2.5f;

private:
	FTimerHandle RespawnTimerHandle;
};
