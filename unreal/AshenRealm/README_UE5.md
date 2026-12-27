# ASHEN REALM — Unreal Engine 5.4 C++ Project Scaffold

This directory contains the idiomatic Unreal Engine 5.4 C++ source structure for **ASHEN REALM — The Last Sovereign**.

> **Note:** This scaffold was authored inside a Linux web sandbox where Unreal Engine 5 and `UnrealBuildTool` are not installed, so it has **not** been compiled against UE5 headers yet.

## Opening & Compiling on Windows (UE 5.4 + Visual Studio 2022)
1. Right-click `AshenRealm.uproject` and select **Generate Visual Studio project files**.
2. Open `AshenRealm.sln` in Visual Studio 2022 (`Development Editor` / `Win64`).
3. Build the `AshenRealm` target and open the editor.
4. Create a character Blueprint subclass (`BP_AshenPlayerCharacter`) from `AAshenPlayerCharacter`, assign your skeletal mesh, ensure weapon sockets `weapon_base` and `weapon_tip` exist on the weapon mesh (and `hand_r_weapon` on the character skeleton), and add these notifies to your attack/dodge montages:
   - `UAnimNotifyState_WeaponTrace` across active swing frames
   - `UAnimNotifyState_IFrames` across dodge roll / parry frames
   - `UAnimNotify_ComboWindow` (`OpenWindow`, `CloseWindow`, `ActionEnded`)
5. Optionally create a `UAshenInputConfig` DataAsset (`DA_AshenInputConfig`) to override the runtime default Enhanced Input bindings (`WASD`, Mouse Look, `Space`/`Shift` Dodge, `LMB`/`J` Light, `RMB`/`K` Heavy, `Q` Parry, `C` Block, `Tab` Lock-On, `F` Heal, `R` Spell, `E` Interact, `Esc` Pause).
