#include "Combat/AnimNotify_ComboWindow.h"
#include "Combat/AshenCombatComponent.h"
#include "Components/SkeletalMeshComponent.h"

void UAnimNotify_ComboWindow::Notify(
	USkeletalMeshComponent* MeshComp,
	UAnimSequenceBase* Animation,
	const FAnimNotifyEventReference& EventReference)
{
	Super::Notify(MeshComp, Animation, EventReference);
	if (!MeshComp || !MeshComp->GetOwner())
	{
		return;
	}

	if (UAshenCombatComponent* Combat = MeshComp->GetOwner()->FindComponentByClass<UAshenCombatComponent>())
	{
		switch (EventType)
		{
		case EAshenComboNotifyEvent::OpenWindow:
			Combat->OpenComboWindow();
			break;
		case EAshenComboNotifyEvent::CloseWindow:
			Combat->CloseComboWindow();
			break;
		case EAshenComboNotifyEvent::ActionEnded:
			Combat->NotifyActionEnded();
			break;
		default:
			break;
		}
	}
}
