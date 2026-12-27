#include "Input/AshenInputConfig.h"
#include "InputAction.h"
#include "InputCoreTypes.h"
#include "InputMappingContext.h"
#include "InputModifiers.h"

namespace
{
	UInputAction* MakeAction(UObject* Outer, const TCHAR* Name, EInputActionValueType ValueType)
	{
		UInputAction* Action = NewObject<UInputAction>(Outer, Name);
		Action->ValueType = ValueType;
		return Action;
	}

	void MapSwizzleNegate(UInputMappingContext* Context, UInputAction* Action, const FKey& Key, bool bSwizzleYXZ, bool bNegate)
	{
		FEnhancedActionKeyMapping& Mapping = Context->MapKey(Action, Key);
		if (bSwizzleYXZ)
		{
			UInputModifierSwizzleAxis* Swizzle = NewObject<UInputModifierSwizzleAxis>(Context);
			Swizzle->Order = EInputAxisSwizzle::YXZ;
			Mapping.Modifiers.Add(Swizzle);
		}
		if (bNegate)
		{
			Mapping.Modifiers.Add(NewObject<UInputModifierNegate>(Context));
		}
	}
}

UAshenInputConfig* UAshenInputConfig::CreateDefaultRuntimeConfig(UObject* Outer)
{
	UAshenInputConfig* Config = NewObject<UAshenInputConfig>(Outer, TEXT("RuntimeAshenInputConfig"));
	UInputMappingContext* IMC = NewObject<UInputMappingContext>(Config, TEXT("IMC_AshenDefault"));
	Config->DefaultMappingContext = IMC;

	Config->MoveAction        = MakeAction(Config, TEXT("IA_Move"),        EInputActionValueType::Axis2D);
	Config->LookAction        = MakeAction(Config, TEXT("IA_Look"),        EInputActionValueType::Axis2D);
	Config->DodgeAction       = MakeAction(Config, TEXT("IA_Dodge"),       EInputActionValueType::Boolean);
	Config->LightAttackAction = MakeAction(Config, TEXT("IA_LightAttack"), EInputActionValueType::Boolean);
	Config->HeavyAttackAction = MakeAction(Config, TEXT("IA_HeavyAttack"), EInputActionValueType::Boolean);
	Config->ParryAction       = MakeAction(Config, TEXT("IA_Parry"),       EInputActionValueType::Boolean);
	Config->BlockAction       = MakeAction(Config, TEXT("IA_Block"),       EInputActionValueType::Boolean);
	Config->LockOnAction      = MakeAction(Config, TEXT("IA_LockOn"),      EInputActionValueType::Boolean);
	Config->HealAction        = MakeAction(Config, TEXT("IA_Heal"),        EInputActionValueType::Boolean);
	Config->CastSpellAction   = MakeAction(Config, TEXT("IA_CastSpell"),   EInputActionValueType::Boolean);
	Config->InteractAction    = MakeAction(Config, TEXT("IA_Interact"),    EInputActionValueType::Boolean);
	Config->PauseAction       = MakeAction(Config, TEXT("IA_Pause"),       EInputActionValueType::Boolean);

	// Movement (WASD -> Axis2D: X = right/left, Y = forward/back)
	MapSwizzleNegate(IMC, Config->MoveAction, EKeys::W, true,  false);
	MapSwizzleNegate(IMC, Config->MoveAction, EKeys::S, true,  true);
	MapSwizzleNegate(IMC, Config->MoveAction, EKeys::D, false, false);
	MapSwizzleNegate(IMC, Config->MoveAction, EKeys::A, false, true);

	// Camera look (Mouse 2D)
	IMC->MapKey(Config->LookAction, EKeys::Mouse2D);

	// Combat & utility
	IMC->MapKey(Config->DodgeAction,       EKeys::SpaceBar);
	IMC->MapKey(Config->DodgeAction,       EKeys::LeftShift);
	IMC->MapKey(Config->LightAttackAction, EKeys::LeftMouseButton);
	IMC->MapKey(Config->LightAttackAction, EKeys::J);
	IMC->MapKey(Config->HeavyAttackAction, EKeys::RightMouseButton);
	IMC->MapKey(Config->HeavyAttackAction, EKeys::K);
	IMC->MapKey(Config->ParryAction,       EKeys::Q);
	IMC->MapKey(Config->BlockAction,       EKeys::C);
	IMC->MapKey(Config->LockOnAction,      EKeys::Tab);
	IMC->MapKey(Config->HealAction,        EKeys::F);
	IMC->MapKey(Config->CastSpellAction,   EKeys::R);
	IMC->MapKey(Config->InteractAction,    EKeys::E);
	IMC->MapKey(Config->PauseAction,       EKeys::Escape);

	return Config;
}
