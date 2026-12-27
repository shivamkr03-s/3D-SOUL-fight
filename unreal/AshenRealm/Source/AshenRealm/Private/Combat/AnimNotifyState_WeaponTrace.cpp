#include "Combat/AnimNotifyState_WeaponTrace.h"
#include "Combat/AshenCombatComponent.h"
#include "Components/SkeletalMeshComponent.h"

void UAnimNotifyState_WeaponTrace::NotifyBegin(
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
			Combat->BeginWeaponTrace(NotifyData);
		}
	}
}

void UAnimNotifyState_WeaponTrace::NotifyEnd(
	USkeletalMeshComponent* MeshComp,
	UAnimSequenceBase* Animation,
	const FAnimNotifyEventReference& EventReference)
{
	Super::NotifyEnd(MeshComp, Animation, EventReference);
	if (MeshComp && MeshComp->GetOwner())
	{
		if (UAshenCombatComponent* Combat = MeshComp->GetOwner()->FindComponentByClass<UAshenCombatComponent>())
		{
			Combat->EndWeaponTrace();
		}
	}
}
