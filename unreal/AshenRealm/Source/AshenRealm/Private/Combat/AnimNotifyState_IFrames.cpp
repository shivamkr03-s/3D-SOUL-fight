#include "Combat/AnimNotifyState_IFrames.h"
#include "Combat/AshenCombatComponent.h"
#include "Components/SkeletalMeshComponent.h"

void UAnimNotifyState_IFrames::NotifyBegin(
	USkeletalMeshComponent* MeshComp,
	UAnimSequenceBase* Animation,
	float TotalDuration,
	const FAnimNotifyEventReference& EventReference)
{
	Super::NotifyBegin(MeshComp, Animation, TotalDuration, EventReference);
	if (MeshComp && MeshComp->GetOwner())
	{
		if (UAshenCombatComponent* Combat = MeshComp->GetOwner()->FindComponentByClass<UAshenCombatComponent>())
		{
			Combat->SetInvulnerable(true);
		}
	}
}

void UAnimNotifyState_IFrames::NotifyEnd(
	USkeletalMeshComponent* MeshComp,
	UAnimSequenceBase* Animation,
	float TotalDuration,
	const FAnimNotifyEventReference& EventReference)
{
	Super::NotifyEnd(MeshComp, Animation, EventReference);
	if (MeshComp && MeshComp->GetOwner())
	{
		if (UAshenCombatComponent* Combat = MeshComp->GetOwner()->FindComponentByClass<UAshenCombatComponent>())
		{
			Combat->SetInvulnerable(false);
		}
	}
}
