#pragma once

#include "CoreMinimal.h"
#include "Animation/AnimNotifies/AnimNotify.h"
#include "AnimNotify_ComboWindow.generated.h"

UENUM(BlueprintType)
enum class EAshenComboNotifyEvent : uint8
{
	OpenWindow  UMETA(DisplayName = "Open Combo Window"),
	CloseWindow UMETA(DisplayName = "Close Combo Window"),
	ActionEnded UMETA(DisplayName = "Action Ended")
};

UCLASS(meta = (DisplayName = "Ashen Combo Window Event"))
class ASHENREALM_API UAnimNotify_ComboWindow : public UAnimNotify
{
	GENERATED_BODY()

public:
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Ashen|Combo")
	EAshenComboNotifyEvent EventType = EAshenComboNotifyEvent::OpenWindow;

	virtual void Notify(USkeletalMeshComponent* MeshComp, UAnimSequenceBase* Animation, const FAnimNotifyEventReference& EventReference) override;
};
