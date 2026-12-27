#include "Core/AshenGameState.h"

AAshenGameState::AAshenGameState()
{
	LastBonfireLocation = FVector(420.f, 0.f, 100.f);
}

void AAshenGameState::SetCurrentBiome(EAshenBiome NewBiome)
{
	if (CurrentBiome != NewBiome)
	{
		CurrentBiome = NewBiome;
		OnBiomeChanged.Broadcast(CurrentBiome);
	}
}

void AAshenGameState::SetActiveBoss(FName BossId, const FText& BossDisplayName)
{
	ActiveBossId = BossId;
	ActiveBossName = BossDisplayName;
	OnBossChanged.Broadcast(ActiveBossId, true);
}

void AAshenGameState::ClearActiveBoss()
{
	if (!ActiveBossId.IsNone())
	{
		const FName PreviousBoss = ActiveBossId;
		ActiveBossId = NAME_None;
		ActiveBossName = FText::GetEmpty();
		OnBossChanged.Broadcast(PreviousBoss, false);
	}
}

void AAshenGameState::RegisterBossDefeated(FName BossId, int32 ShardReward)
{
	if (!DefeatedBossIds.Contains(BossId))
	{
		DefeatedBossIds.Add(BossId);
		AddShards(ShardReward);
	}
}

void AAshenGameState::AddShards(int32 Amount)
{
	if (Amount <= 0)
	{
		return;
	}
	TotalShards += Amount;
	OnShardsChanged.Broadcast(TotalShards);
}

void AAshenGameState::SetEclipsePhaseActive(bool bActive)
{
	if (bEclipsePhaseActive != bActive)
	{
		bEclipsePhaseActive = bActive;
		OnEclipseChanged.Broadcast(bEclipsePhaseActive);
	}
}

void AAshenGameState::SetLastBonfireTransform(const FVector& Location, const FRotator& Rotation)
{
	LastBonfireLocation = Location;
	LastBonfireRotation = Rotation;
}
