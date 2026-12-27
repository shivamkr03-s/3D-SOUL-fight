using UnrealBuildTool;
using System.Collections.Generic;

public class AshenRealmEditorTarget : TargetRules
{
	public AshenRealmEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V5;
		IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_4;
		ExtraModuleNames.Add("AshenRealm");
	}
}
