# Tinkering Station → Library (from the game, level range 31–40)

Source: 2 gameplay videos from the user (3 December 2026). The Library holds the best values extracted for recalibration and crafting; "Max" here is the highest value that attribute can have. **It is not a passive bonus**: a value applies only if the weapon or piece carries that attribute.

Assault Rifles were added from a separate video (3 December 2026).

## Weapons

Core attributes (by class):

| Class | Core 1 | Core 2 |
|---|---|---|
| Assault Rifles | Assault Rifle Damage 15% | Health Damage 21% |
| Rifles | Rifle Damage 15% | Critical Hit Damage 34% |
| Marksman Rifles | Marksman Rifle Damage 15% | Headshot Damage 111% |
| LMGs | LMG Damage 15% | DMG to target out of cover 12% |
| SMGs | SMG Damage 15% | Critical Hit Chance 21% |
| Shotguns | Shotgun Damage 15% | Damage to Armor 12% |
| Pistols | Pistol Damage 15% | — |

Highest values of the 3rd attribute (weapon minor), the same for all classes. The stat that is in the class's core is not in this list (Health Damage on AR, CHD on Rifle, HSD on MMR, DTOC on LMG, CHC on SMG, Damage to Armor on Shotgun; Pistol carries all 13 attributes):

| Attribute | Max | div2hub `range_max` |
|---|---|---|
| Damage to Armor | 6% | 6% |
| Critical Hit Chance | 9.5% | 9.5% |
| Health Damage | **9.5%** | 10% |
| DMG to target out of cover | 10% | 10% |
| Headshot Damage | 10% | 10% |
| Critical Hit Damage | 10% | 10% |
| Reload Speed | 12% | 12% |
| Stability | 12% | 12% |
| Accuracy | 12% | 12% |
| Optimal Range | 24% | 24% |
| Magazine Size | 12.5% | 12.5% |
| Rate of Fire | 5% | 5% |
| Swap Speed | 15% | 15% |

## Gear

The same for all six piece types (Mask, Body Armor, Backpack, Gloves, Holster, Kneepads):

- Core: Armor 170,001, Skill Tier 1, Weapon Damage 15%
- Attributes: Weapon Handling 8%, Critical Hit Chance 6%, Critical Hit Damage 12%, Headshot Damage 10%, Armor Regen 4,925, Hazard Protection 10%, Health 18,935, Explosive Resistance 10%, Skill Damage 10%, Repair Skills 20%, Skill Haste 12%, Status Effects 10%

The only difference from div2hub is Armor: 170,000 → 170,001 (rounding).

## Talents

The in-game text, exactly as in the right-hand panel. "dimmed" = grey in the list (not in the Library yet); "red" = the panel is red, with a REQUIRES line. The differences from the div2hub CSVs are at the end. The interface shows this text through [talents.json](talents.json) (instead of the div2hub text); if this table changes, update the JSON too.

### Assault Rifles — counter (35/35)

35 talents, all in the Library. From a separate video (3 December 2026). The text of the shared talents is the same as for the other classes; the ones specific to AR: Near Sighted, On Empty, Overflowing (same as div2hub).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 18 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. |  |
| 26 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. |  |
| 28 | Near Sighted | Receive +80% stability at the cost of -35% optimal range. |  |
| 29 | Measured | The top half of the magazine has 25% rate of fire and -25% weapon damage. The bottom half of the magazine has -18% rate of fire and 30% total weapon damage. |  |
| 30 | On Empty | Reloading from empty grants +60% weapon handling for 10s. |  |
| 31 | Stabilize | Firing your weapon increases Weapon Accuracy by 1% and Weapon Stability by 1% per shot, up to 60%. If you stop firing, the bonuses reset after 4 seconds. |  |
| 32 | Overflowing | Every 3 reloads from empty increases your base magazine capacity by 100%. |  |
| 33 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |
| 34 | Precision Strike | Killing enemies farther than 20m builds up stacks. Max stack is 3. Hitting an enemy within 20m will use all stacks to provide +20% Amplified Damage to enemies within 20m for 5s. |  |
| 35 | Boiling Point | The first 53% of your magazine will have -100% Critical Hit Chance. The rest will have 100%. |  |

### Rifles — counter (31/34 at start, 33/34 after the player extracted two internals)

34 talents in the list. Head Scratcher shown dimmed (not in library). Immobilize and Technophobia were dimmed until extracted mid-video.

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. | dimmed |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. |  |
| 28 | Rifleman | Landing headshots adds a stack of bonus +10% weapon damage for 5s. Max stack is 5. Additional headshots refresh the duration. |  |
| 29 | Boomerang | Critical hits have a 50% chance to return the bullet to the magazine. If a bullet is returned to the magazine the next shot has +40% increased damage. |  |
| 30 | Lucky Shot | Magazine capacity is increased by 20%. Missed shots from cover have a 100% chance to return to the magazine. |  |
| 31 | Determined | After killing an enemy with a headshot the next shot landed on any enemy will be a guaranteed headshot. While the talent is active killing an enemy will not retrigger the talent. |  |
| 32 | Behind You | Amplifies weapon damage by +20% to enemies that are not targeting you. |  |
| 33 | Precision Strike | Killing enemies farther than 20m builds up stacks. Max stack is 3. Hitting an enemy within 20m will use all stacks to provide +20% Amplified Damage to enemies within 20m for 5s. |  |
| 34 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |

### Marksman Rifles — counter (32/34)

34 talents in the list. Head Scratcher and Technophobia shown dimmed (not in library). First Blood panel is red (requirement: 8x scope).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. | dimmed |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. | dimmed |
| 28 | Naked | Hitting an enemy with no armor grants +50% headshot damage for 5s. |  |
| 29 | First Blood | If scoped, your first shot fired from out of combat or after fully reloading from empty deals headshot damage to any part of the body hit. REQUIRES: Requires a Scope with 8x magnification or higher | red |
| 30 | Lucky Shot | Magazine capacity is increased by 20%. Missed shots from cover have a 100% chance to return to the magazine. |  |
| 31 | Determined | After killing an enemy with a headshot the next shot landed on any enemy will be a guaranteed headshot. While the talent is active killing an enemy will not retrigger the talent. |  |
| 32 | Behind You | Amplifies weapon damage by +20% to enemies that are not targeting you. |  |
| 33 | Precision Strike | Killing enemies farther than 20m builds up stacks. Max stack is 3. Hitting an enemy within 20m will use all stacks to provide +20% Amplified Damage to enemies within 20m for 5s. |  |
| 34 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |

### LMGs — counter (32/35)

35 talents in the list. Immobilize, Head Scratcher, Technophobia shown dimmed (not in library).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. | dimmed |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. | dimmed |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. | dimmed |
| 28 | Unhinged | Grants +18% weapon damage at the cost of -25% Stability and -25% Accuracy. |  |
| 29 | Frenzy | For every 10 bullets in the magazine capacity, gain +3% rate of fire and +3% weapon damage for 9s when reloading from empty. |  |
| 30 | Measured | The top half of the magazine has 25% rate of fire and -25% weapon damage. The bottom half of the magazine has -18% rate of fire and 30% total weapon damage. |  |
| 31 | Stabilize | Firing your weapon increases Weapon Accuracy by 1% and Weapon Stability by 1% per shot, up to 60%. If you stop firing, the bonuses reset after 4 seconds. |  |
| 32 | Precision Strike | Killing enemies farther than 20m builds up stacks. Max stack is 3. Hitting an enemy within 20m will use all stacks to provide +20% Amplified Damage to enemies within 20m for 5s. |  |
| 33 | Overwhelm | Suppressing an enemy, that is not currently suppressed, grants +10% weapon damage for 12 seconds. Max stack is 4. |  |
| 34 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |
| 35 | Boiling Point | The first 53% of your magazine will have -100% Critical Hit Chance. The rest will have 100%. |  |

### SMGs — counter (30/33 at start, 31/33 after an extraction)

33 talents in the list. Technophobia and Boiling Point shown dimmed at the end (not in library).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. |  |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. | dimmed |
| 28 | Outsider | After killing an enemy, gain 100% optimal range and +100% accuracy for 10s. |  |
| 29 | Unwavering | Swapping to this weapon grants +300% weapon handling for 5s. Kills refresh the buff. Swapping away disables this from all weapons for 5s. |  |
| 30 | Measured | The top half of the magazine has 25% rate of fire and -25% weapon damage. The bottom half of the magazine has -18% rate of fire and 30% total weapon damage. |  |
| 31 | Stabilize | Firing your weapon increases Weapon Accuracy by 1% and Weapon Stability by 1% per shot, up to 60%. If you stop firing, the bonuses reset after 4 seconds. |  |
| 32 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |
| 33 | Boiling Point | The first 53% of your magazine will have -100% Critical Hit Chance. The rest will have 100%. | dimmed |

### Shotguns — counter (31/31)

31 talents in the list. Nothing dimmed or red.

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. |  |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. |  |
| 28 | Pummel | 3 consecutive kills refills the magazine and grants +40% weapon damage for 10s. |  |
| 29 | Pumped Up | Reloading grants +1% weapon damage for 10s. Stacks up to 25 times. |  |
| 30 | Brazen | Receive +3.5% Amplified Damage on the next shot with the weapon for each pellet that hits the target, if at least 6 pellets hit. |  |
| 31 | Back and Forth | Swapping to this weapon grants +10% Rate of Fire and +9% Weapon Damage for 10s. Swapping from this weapon grants +5% Rate of Fire and +4.5% Weapon Damage for 10s. Receiving one of the bonus groups will remove the other if it's still active. Two instances of this Talent will not function at the same time. |  |

### Pistols — counter (29/31)

31 talents in the list. Head Scratcher and Technophobia shown dimmed (not in library).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Breadbasket | Landing body shots adds a stack of bonus +55% headshot damage to the next headshot for 10s. Max stack is 3. |  |
| 2 | Killer | Killing an enemy with a critical hit grants +70% critical hit damage for 10s. |  |
| 3 | Preservation | Killing an enemy repairs 10% armor over 5s. Headshot kills improve the repair by an additional 10%. |  |
| 4 | Optimist | Weapon damage is increased by +3.5% for every 10% ammo missing from the magazine. |  |
| 5 | Strained | Gain +10% critical hit damage for every 0.5s you are firing. Stacks up to 5 times. |  |
| 6 | Close & Personal | Killing a target within 7m grants +30% weapon damage for 10s. |  |
| 7 | Fast Hands | Critical hits add a stack of 3% reload speed bonus. Max stack is 40. |  |
| 8 | Sadist | Amplifies weapon damage by 30% to bleeding enemies. After 4 kills, applies bleed to the next enemy you hit. |  |
| 9 | Vindictive | Killing an enemy with a status effect applied grants you and all allies within 15m 16% critical hit chance and 16% critical hit damage for 20s. |  |
| 10 | Ranger | Amplifies weapon damage by 2% for every 4m you are away from your target. |  |
| 11 | Steady Handed | Hits grant a stack of +1% Accuracy and Stability. At 100 stacks, consumes them to refill the magazine. |  |
| 12 | Spike | Headshots grant +20% skill damage for 15s. |  |
| 13 | Eyeless | Amplifies weapon damage by 30% to blinded enemies. After 4 kills, applies blind to the next enemy you hit. |  |
| 14 | Ignited | Amplifies weapon damage by 25% to burning enemies. After 4 kills, applies burn to the next enemy you hit. |  |
| 15 | Perpetuation | Headshots grant +75% status effect damage and duration to the next status effect you apply. Cooldown: 20s |  |
| 16 | Reformation | Headshots grant +60% skill repair for 15s. |  |
| 17 | Future Perfect | Weapon kills grant +1 skill tier for 15s. Stacks up to 3 times. Weapon kills at skill tier 6 grant overcharge for 15s. Overcharge cooldown: 90s |  |
| 18 | In Sync | Hitting an enemy grants +15% skill damage for 5s. Using a non-shield skill or damaging an enemy with a skill grants +15% weapon damage for 5s. Damage increases are doubled while both buffs are active at the same time. |  |
| 19 | Flatline | Amplifies weapon damage by 15% to pulsed enemies. After 4 kills, applies pulse to the next enemy you hit. |  |
| 20 | Sledgehammer | Dealing damage with a grenade applies a mark on target. Targets with mark will take 15% more damage to armor from the agent that applied the mark and have a -20% movement speed. Mark will disappear after 10 seconds. |  |
| 21 | Thunder Strike | Amplifies weapon damage by 30% to shocked enemies. After 4 kills, applies shock to the next enemy you hit. |  |
| 22 | Pressure Point | Amplifies weapon damage by 15% to enemies under Status Effects. |  |
| 23 | Streamline | Increase Weapon Damage by 42% when no Skills are on cooldown. |  |
| 24 | Soft Spot | Destroying a Weakpoint grants +27% Weapon Damage for 10s. |  |
| 25 | Immobilize | Amplifies weapon damage by 20% to ensnared enemies. After 4 kills, applies Ensnare to the next enemy you hit. |  |
| 26 | Head Scratcher | Amplifies weapon damage by 30% to confused enemies. After 4 kills, applies Confuse to the next enemy you hit. | dimmed |
| 27 | Technophobia | Deal +30% Amplified Damage to Skill Proxies and Mechanical Enemies. | dimmed |
| 28 | Salvage | Killing a target has a +70% chance to refill the magazine. |  |
| 29 | Finisher | Swapping from this weapon within 10s of killing an enemy grants 30% critical hit chance and 30% critical hit damage for 15s. |  |
| 30 | Lucky Shot | Magazine capacity is increased by 20%. Missed shots from cover have a 100% chance to return to the magazine. |  |
| 31 | Determined | After killing an enemy with a headshot the next shot landed on any enemy will be a guaranteed headshot. While the talent is active killing an enemy will not retrigger the talent. |  |

### Body Armor — counter (24/24)

24 talents in the list. Focus panel is red (requirement: 8x scope).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Tag Team | The last enemy you have damaged with a skill is marked. Dealing weapon damage to that enemy consumes the mark to reduce active cooldowns by 6s. Cooldown: 4s |  |
| 2 | Kinetic Momentum | When in combat, each skill generates a stack while active or not on cooldown. Stacks increase your total skill damage by 1.5% and total skill repair by 2%. Up to 15 stacks per skill. Lost when on cooldown. |  |
| 3 | Skilled | Skill kills have a 25% chance to reset skill cooldowns. |  |
| 4 | Spotter | Amplifies total weapon and skill damage by 15% to pulsed enemies. |  |
| 5 | Explosive Delivery | Whenever you throw a skill, 1.5 seconds after landing, it creates an explosion damaging enemies within 5m. Damage scales with skill tier dealing 25-100% damage of a concussion grenade. At most once per skill. |  |
| 6 | Empathic Resolve | Repairing an ally increases their total weapon and skill damage by 3-15% for 20s. 1-7% if self. Effectiveness increased by your skill tier. |  |
| 7 | Overwatch | After staying in cover for 10s, increases you and your allies' total weapon and skill damage by 12% as long as you remain in cover or in a cover-to-cover move. |  |
| 8 | Intimidate | While you have bonus armor, gain 3 stack each second up to a max of 9. Each stack increases weapon damage by 4% to enemies within 10m. All stacks are lost when you have no bonus armor. |  |
| 9 | Unbreakable | When your armor is depleted, repair 95% of your armor. Cooldown: 60s |  |
| 10 | Vanguard | Deploying a shield makes it invulnerable for 5s and grants 45% of your armor as bonus armor to all other allies for 20s. Cooldown: 25s |  |
| 11 | Protected Reload | Grants +20% bonus armor while reloading. Grants 0-18% of your armor as bonus armor to all other allies when they are reloading, based on your [armor icon] core attribute. |  |
| 12 | Glass Cannon | All damage you deal is amplified by 25%. All damage you take is amplified by 50%. |  |
| 13 | Gunslinger | Weapon swapping increases total weapon damage by 23% for 5s. This buff is lost for 5s if you weapon swap while it is active. |  |
| 14 | Focus | Increases total weapon damage by 5% every second you are aiming while scoped 8x or higher, up to 50%. REQUIRES: Requires a Scope with 8x magnification or higher | red |
| 15 | Braced | While in cover weapon handling is increased by +45%. |  |
| 16 | Spark | Damaging enemies with a skill increases total weapon damage by 15% for 15s. |  |
| 17 | Obliterate | Critical hits increase total weapon damage by 1% for 10s. Stacks up to 20 times. |  |
| 18 | Trauma | Applies blind to an enemy hit in the head. Cooldown: 30s. Applies bleed to an enemy hit in the chest. Cooldown: 30s |  |
| 19 | Reassigned | Killing an enemy adds 1 round of a random special ammo into your sidearm. Cooldown: 15s |  |
| 20 | Mad Bomber | Grenade radius is increased by +50%. Grenades that kill an enemy are refunded. Grenades can now be "cooked" by holding the fire button, making them explode earlier. Gain +15% bonus armor while aiming grenades. |  |
| 21 | Tamper Proof | Enemies that walk within 3m of your hive, turret, or remote pulse are shocked. Arm time: 2s. Cooldown per skill: 10s |  |
| 22 | Efficient | Using an armor kit has a 50% chance to not consume the armor kit. Specialization armor kit bonuses are increased by 100%. Requires 10 seconds to arm talent |  |
| 23 | Entrench | If you are below 30% armor, headshots from cover repair 20% of your armor. Cooldown: 2s |  |
| 24 | Headhunter | After killing an enemy with a headshot, your next weapon hit within 30s deals an additional 125% of that killing blow's damage. Damage is capped to 800% of your weapon damage. This is raised to 1250% if your headshot damage is greater than 150%. |  |

### Backpacks — counter (22/22)

22 talents in the list. Opportunistic panel is red (requirement: MMR or shotgun drawn).

| # | Talent | Description (in game) | State |
|---|---|---|---|
| 1 | Combined Arms | Shooting an enemy increases total skill damage by 25% for 3s. |  |
| 2 | Energize | Using an armor kit grants +1 skill tier for 15s. If already at skill tier 6, grants overcharge. Cooldown: 60s |  |
| 3 | Tech Support | Skill kills increase total skill damage by 25% for 20s. |  |
| 4 | Calculated | Kills from cover reduce skill cooldowns by 10%. |  |
| 5 | Shock and Awe | Applying a status effect to an enemy increases total skill damage and repair by 20% for 20s. |  |
| 6 | Safeguard | While at full armor, increases total skill repair by 130%. |  |
| 7 | Overclock | Allies within 7m of your deployed skills, gain +25% reload speed and reduces their active cooldowns by 0.2s each second. |  |
| 8 | Bloodsucker | Killing an enemy adds a stack of +10% bonus armor for 10s. Max stack is 10. |  |
| 9 | Leadership | Performing a cover to cover grants 15% of your armor as bonus armor to you and all allies for 10s. This is doubled if you end within 10m of an enemy. Cooldown: 10s |  |
| 10 | Protector | When your shield is damaged, you gain +5% bonus armor and all other allies gain 15% of your armor as bonus armor for 3s. Cooldown: 3s |  |
| 11 | Vigilance | Increases total weapon damage by 25%. Taking damage disables this buff for 4s. |  |
| 12 | Versatile | Amplifies total weapon damage for 10s when swapping between your primary and secondary weapons if they are different. 35% to enemies within 15m for Shotguns and SMGs. 35% to enemies further than 25m for Rifles and Marksman Rifles. 10% to enemies between 15-25m for LMGs and Assault Rifles. At most once per 5s per weapon type. |  |
| 13 | Opportunistic | Enemies you hit with shotguns and marksman rifles amplifies the damage they take by 10% from all sources for 5s. REQUIRES: Requires a Marksman Rifle or Shotgun Drawn | red |
| 14 | Unstoppable Force | Killing an enemy increases total weapon damage by 5% for 15s. Stacks up to 5 times. |  |
| 15 | Companion | While you are within 5m of an ally or skill, total weapon damage is increased by 15%. |  |
| 16 | Composure | While in cover, increases total weapon damage by 15%. |  |
| 17 | Concussion | Headshots increase total weapon damage by 10% for 1.5s. 5s with marksman rifles. Headshot kills increase total weapon damage by 15% for 10s. |  |
| 18 | Creeping Death | When you apply a status effect, it is also applied to all enemies within 8m of your target. Cooldown: 15s |  |
| 19 | Wicked | Applying a status effect increases total weapon damage by 18% for 20s. |  |
| 20 | Galvanize | Applying a blind, ensnare, confuse, or shock to an enemy grants 40% of your armor as bonus armor to allies within 20m of that enemy for 10s. |  |
| 21 | Clutch | If you are below 15% armor, critical hits repair 2.5% missing armor. Kills allow you to repair up to 100% armor for 4-10s, based on your number of [red] core attributes. |  |
| 22 | Adrenaline Rush | Whenever you are within 10m of an enemy, gain 20% bonus armor for 5s. Stacks up to 3 times. Cooldown: 5s |  |

### Differences vs div2hub

Compared numbers in order (percent, durations, stacks) and class compatibility. Wording-only differences are not listed unless a number differs.

- [Rifles, Marksman Rifles, LMGs, SMGs, Shotguns, Pistols] **Soft Spot** — game numbers [27, 10] vs CSV [19, 15]. CSV text: "Destroying a Weakpoint grants 19% Weapon Damage for 15s."
- [Shotguns] **Pumped Up** — game numbers [1, 10, 25] vs CSV [1.2, 10, 25]. CSV text: "Reloading grants +1.2% weapon damage for 10s. Stacks up to 25 times."
- [Pistols] CSV lists **Back and Forth** (assault-rifle|smg|lmg|rifle|marksman-rifle|shotgun|pistol) but it is not in the in-game library list
- [Body Armor] **Empathic Resolve** — game numbers [3, -15, 20, 1, -7] vs CSV [3, -15, 10, 1, -7]. CSV text: "Repairing an ally, increases their total weapon and skill damage by 3-15% for 10s. 1-7% if self. Effectiveness increased by your skill tier."
- [Body Armor] **Protected Reload** — game numbers [20, 0, -18] vs CSV [20, 0, -18, 3, 18]. CSV text: "Grants +20% bonus armor while reloading. Grants 0%-18% of your armor as bonus armor to all other allies when they are reloading  Each blue core attribute adds 3% to the bonus armour Maximum is 18%"
- [Body Armor] **Focus** — game numbers [5, 8, 50, 8] vs CSV [5, 8, 50]. CSV text: "Increases total weapon damage by 5% every second you are aiming while scoped 8x or higher, up to 50%."
- [Body Armor] **Tamper Proof** — game numbers [3, 2, 10] vs CSV [3, 2, 10, 8]. CSV text: "Enemies that walk within 3 meters of your hive, turret, remote pulse, or decoy are shocked. Arm time: 2 seconds. Cooldown per skill: 10 seconds.(8s)"
- [Backpacks] **Tech Support** — game numbers [25, 20] vs CSV [25, 25]. CSV text: "Skill kills increase total skill damage by 25% for 25s."
- [Backpacks] **Unstoppable Force** — game numbers [5, 15, 5] vs CSV [5, 15, 5, 2]. CSV text: "Killing an enemy increases total weapon damage by 5% for 15s. Stacks up to 5 times. Grenade kills add 2 stacks."
- [Backpacks] **Concussion** — game numbers [10, 1.5, 5, 15, 10] vs CSV [10, 1.5, 5, 15, 10, 25]. CSV text: "Headshots increase total weapon damage by 10% for 1.5s. 5s with marksman rifles. Headshot kills increase total weapon damage by 15% for 10s. Both buffs can be active for an increase of 25% total weapon damage"
- [Backpacks] **Clutch** — game numbers [15, 2.5, 100, 4, -10] vs CSV [15, 2.5, 2.5, 4, 0, 1, 10]. CSV text: "When you are below 15% armor, critical hits repair 2.5% of missing armor. On kill, critical hits repair 2.5% of missing armor for 4 seconds. Lowest possible repair is 0% armour  Each red core attribute adds 1 second to the time. Maximum is 10 seconds."

Notes on the list above:
- Numbers that only appear in the CSV (Protected Reload "3% per blue core", Tamper Proof "(8s)", Unstoppable Force "grenade kills add 2 stacks", Concussion "both buffs 25%") are not shown in the game panel; the game values that are shown agree.
- Focus: the extra "8" is the REQUIRES line (8x scope), not a value difference.
- Clutch: the CSV describes the older mechanic; game says kills allow repairing up to 100% armor for 4-10s based on number of red core attributes.

#### Wording differences that change meaning (numbers equal)
- Precision Strike: game "use all stacks to provide +20% Amplified Damage"; CSV "20% amplified damage per stack".
- Streamline: game "when no Skills are on cooldown"; CSV "when no Skills are Deployed or on Cooldown".
- In Sync: game "Using a non-shield skill"; CSV "Using a skill".
- Head Scratcher: game "Amplifies weapon damage by 30% to confused enemies"; CSV "Deal 30% Amplified Damage to confused enemies".
- Tamper Proof: game lists hive, turret, remote pulse; CSV adds decoy.
