#include "Core/AshenGameMode.h"
#include "AshenRealm.h"
#include "Characters/AshenPlayerCharacter.h"
#include "Core/AshenGameState.h"
#include "TimerManager.h"

AAshenGameMode::AAshenGameMode()
{
	DefaultPawnClass = AAshenPlayerCharacter::StaticClass();
	GameStateClass = AAshenGameState::StaticClass();
}

void AAshenGameMode::BeginPlay()
{
	Super::BeginPlay();
	UE_LOG(LogAshenRealm, Log, TEXT("ASHEN REALM GameMode initialized."));
}

void AAshenGameMode::NotifyBossEncounterStarted(FName BossId, const FText& BossDisplayName)
{
	if (AAshenGameState* AshenGS = GetGameState<AAshenGameState>())
	{
		AshenGS->SetActiveBoss(BossId, BossDisplayName);
	}
}

void AAshenGameMode::NotifyBossDefeated(FName BossId, int32 ShardReward)
{
	if (AAshenGameState* AshenGS = GetGameState<AAshenGameState>())
	{
		AshenGS->RegisterBossDefeated(BossId, ShardReward);
		AshenGS->ClearActiveBoss();
	}
}

void AAshenGameMode::HandlePlayerDeath(AAshenPlayerCharacter* PlayerCharacter)
{
	if (!PlayerCharacter)
	{
		return;
	}

	if (AAshenGameState* AshenGS = GetGameState<AAshenGameState>())
	{
		AshenGS->IncrementDeathCount();
		AshenGS->ClearActiveBoss();
	}

	FTimerDelegate RespawnDelegate;
	RespawnDelegate.BindUObject(this, &AAshenGameMode::RespawnAtActiveBonfire, PlayerCharacter);
	GetWorldTimerManager().SetTimer(RespawnTimerHandle, RespawnDelegate, RespawnDelaySeconds, false);
}

void AAshenGameMode::RespawnAtActiveBonfire(AAshenPlayerCharacter* PlayerCharacter)
{
	if (!PlayerCharacter)
	{
		return;
	}

	if (const AAshenGameState* AshenGS = GetGameState<AAshenGameState>())
	{
		PlayerCharacter->SetActorLocationAndRotation(
			AshenGS->GetLastBonfireLocation(),
			AshenGS->GetLastBonfireRotation(),
			false,
			nullptr,
			ETeleportType::TeleportPhysics
		);
	}

	PlayerCharacter->ResetAfterRespawn();
}
