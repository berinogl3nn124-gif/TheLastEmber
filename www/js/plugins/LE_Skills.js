/*:
 * @plugindesc The Last Ember - Real-time weapon skills.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Skill Stamina Cost
 * @desc Stamina cost for skills 1 and 2.
 * @default 25
 *
 * @help
 * 1 - Whirlwind (wind area attack)
 * 2 - Ember Slash (forward fire slash)
 * 3 - Ember Mend (heals more HP per rank)
 * Skill upgrades increase power and significantly reduce cooldowns.
 * Skills must be unlocked and upgraded with skill points earned on level-up.
 *
 * Requires LE_Core, LE_Hitbox, and LE_PlayerCombat.
 */

(function() {
    var parameters = PluginManager.parameters('LE_Skills');
    var staminaCost = Number(parameters['Skill Stamina Cost'] || 25);

    window.LE = window.LE || {};
    window.LE.Skills = {
        parameters: {
            staminaCost: isNaN(staminaCost) ? 25 : staminaCost
        },
        definitions: [
            {id: 1, name: 'Whirlwind',
                description: 'Wind area attack; stronger and wider per rank.',
                maxRank: 3, cooldownFrames: [240, 150, 90]},
            {id: 2, name: 'Ember Slash',
                description: 'Fire slash in front of the player; damage grows per rank.',
                maxRank: 3, cooldownFrames: [300, 180, 120]},
            {id: 3, name: 'Ember Mend',
                description: 'Restore more HP with each rank.',
                maxRank: 3, cooldownFrames: [720, 480, 300]}
        ],
        cooldown1: 0,
        cooldown2: 0,
        cooldown3: 0
    };

    window.LE.Skills.getLevel = function(id) {
        var save = LE.Core.ensureSaveData();
        return save.unlockedSkills.indexOf(id) >= 0 ?
            Number(save.skillLevels[id]) || 1 : 0;
    };

    window.LE.Skills.cooldownForLevel = function(id, level) {
        var skill = this.definitions[id - 1];
        if (!skill) {
            throw new Error('Unknown skill: ' + id);
        }
        var rank = Math.max(1, Math.min(
            skill.maxRank, Number(level) || 1
        ));
        return skill.cooldownFrames[rank - 1];
    };

    window.LE.Skills.menuLabel = function(id) {
        var level = this.getLevel(id);
        var skill = this.definitions[id - 1];
        var currentCooldown = this.cooldownForLevel(id, level || 1);
        var cooldownText = (currentCooldown / 60).toFixed(1) + 's';
        if (level === 0) {
            return skill.name + ' - Unlock (1pt) | CD ' +
                cooldownText;
        }
        if (level >= skill.maxRank) {
            return skill.name + ' - MAX ' + level + ' | CD ' +
                cooldownText;
        }
        return skill.name + ' - Rank ' + level + '>' +
            (level + 1) + ' (' + (level + 1) + 'pt) | CD ' +
            cooldownText + ' -> ' +
            (this.cooldownForLevel(id, level + 1) / 60).toFixed(1) + 's';
    };

    window.LE.Skills.learnOrUpgrade = function(id) {
        if (id < 1 || id > this.definitions.length) {
            throw new Error('Unknown skill: ' + id);
        }
        var save = LE.Core.ensureSaveData();
        var skill = this.definitions[id - 1];
        var level = this.getLevel(id);
        var cost = level === 0 ? 1 : level + 1;
        if (level >= skill.maxRank || save.skillPoints < cost) {
            return false;
        }
        save.skillPoints -= cost;
        if (level === 0) {
            save.unlockedSkills.push(id);
            level = 1;
        } else {
            level++;
        }
        save.skillLevels[id] = level;
        return true;
    };

    function spendStamina(cost) {
        var save = LE.Core.ensureSaveData();
        if (save.stamina < cost) {
            AudioManager.playSe({name: 'Buzzer1', pan: 0, pitch: 100,
                volume: 70});
            return false;
        }
        save.stamina -= cost;
        return true;
    }

    function enemiesAtRadius(reach, damage) {
        var events = $gameMap.events();
        var hit = 0;
        for (var i = 0; i < events.length; i++) {
            var event = events[i];
            var eventData = event.event();
            if (!eventData || !eventData.note ||
                    eventData.note.indexOf('<LEEnemy:') < 0) {
                continue;
            }
            var enemy = LE.PlayerCombat.getEnemyData(event);
            if (enemy.dead) {
                continue;
            }
            if (LE.Hitbox.tileDistance($gamePlayer.x, $gamePlayer.y,
                    event.x, event.y) <= reach) {
                LE.PlayerCombat.damageEnemy(event, damage);
                hit++;
            }
        }
        return hit;
    }

    function emberSlash(reach, damage) {
        var facing = $gamePlayer.direction();
        var events = $gameMap.events();
        var hit = 0;
        for (var i = 0; i < events.length; i++) {
            var event = events[i];
            var eventData = event.event();
            if (!eventData || !eventData.note ||
                    eventData.note.indexOf('<LEEnemy:') < 0) {
                continue;
            }
            var enemy = LE.PlayerCombat.getEnemyData(event);
            if (!enemy.dead &&
                    LE.Hitbox.canAttack($gamePlayer, event, facing, reach) &&
                    LE.Hitbox.canReachLine($gamePlayer, event, reach)) {
                LE.PlayerCombat.damageEnemy(event, damage);
                hit++;
            }
        }
        return hit;
    }

    function heal(ratio) {
        var actor = $gameParty.leader();
        if (!actor) {
            return;
        }
        var amount = Math.floor(actor.mhp * ratio);
        actor.gainHp(amount);
        $gamePlayer.requestAnimation(42);
        $gameScreen.startFlash([96, 255, 160, 120], 12);
        AudioManager.playSe({name: 'Heal2', pan: 0, pitch: 110,
            volume: 90});
    }

    function updateSkills() {
        if (LE.Skills.cooldown1 > 0) {
            LE.Skills.cooldown1--;
        }
        if (LE.Skills.cooldown2 > 0) {
            LE.Skills.cooldown2--;
        }
        if (LE.Skills.cooldown3 > 0) {
            LE.Skills.cooldown3--;
        }
        if (!$gameMap || $gameMap.isEventRunning()) {
            return;
        }

        if (LE.Core.isActionKeyTriggered('le_skill1') &&
                LE.Skills.cooldown1 === 0 &&
                LE.Skills.getLevel(1) > 0 &&
                spendStamina(LE.Skills.parameters.staminaCost)) {
            var whirlwindLevel = LE.Skills.getLevel(1);
            LE.Skills.cooldown1 =
                LE.Skills.cooldownForLevel(1, whirlwindLevel);
            $gamePlayer.requestAnimation(93);
            enemiesAtRadius(
                2 + (whirlwindLevel >= 3 ? 1 : 0),
                24 + (whirlwindLevel - 1) * 10
            );
            $gameScreen.startShake(3, 2, 12);
            LE.Audio.playSe('Skill1');
        }

        if (LE.Core.isActionKeyTriggered('le_skill2') &&
                LE.Skills.cooldown2 === 0 &&
                LE.Skills.getLevel(2) > 0 &&
                spendStamina(LE.Skills.parameters.staminaCost)) {
            var slashLevel = LE.Skills.getLevel(2);
            LE.Skills.cooldown2 =
                LE.Skills.cooldownForLevel(2, slashLevel);
            $gamePlayer.requestAnimation(8);
            emberSlash(
                3 + (slashLevel >= 3 ? 1 : 0),
                40 + (slashLevel - 1) * 15
            );
            LE.Audio.playSe('Skill2');
        }

        if (LE.Core.isActionKeyTriggered('le_skill3') &&
                LE.Skills.cooldown3 === 0 &&
                LE.Skills.getLevel(3) > 0 &&
                spendStamina(LE.Skills.parameters.staminaCost)) {
            var healLevel = LE.Skills.getLevel(3);
            LE.Skills.cooldown3 =
                LE.Skills.cooldownForLevel(3, healLevel);
            heal(0.25 + (healLevel - 1) * 0.05);
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        updateSkills();
    };
})();
