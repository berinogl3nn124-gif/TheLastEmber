/*:
 * @plugindesc The Last Ember - Enemy loot and material drops.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Monster Fang Chance
 * @desc Percent chance to drop Monster Fang.
 * @default 35
 *
 * @param Wolf Hide Chance
 * @desc Percent chance to drop Wolf Hide.
 * @default 25
 *
 * @help
 * Loot is stored in LE.save.inventory using material names.
 * Requires LE_PlayerCombat.
 */

(function() {
    var parameters = PluginManager.parameters('LE_Loot');
    var fangChance = Number(parameters['Monster Fang Chance'] || 35);
    var hideChance = Number(parameters['Wolf Hide Chance'] || 25);
    window.LE = window.LE || {};
    window.LE.Loot = {
        parameters: {
            fangChance: isNaN(fangChance) ? 35 : fangChance,
            hideChance: isNaN(hideChance) ? 25 : hideChance
        },
        lastDrop: null
    };

    function addMaterial(name, count) {
        var save = LE.Core.ensureSaveData();
        save.inventory[name] = (save.inventory[name] || 0) + count;
    }

    window.LE.Loot.drop = function(enemy) {
        var drops = [];
        LE.Loot.lastDrop = null;
        if (LE.Progression) {
            var experience = Number(enemy.exp) || 0;
            LE.Progression.gainExp(
                experience > 0 ? experience : enemy.boss ? 100 : 25
            );
        }
        var roll = Math.random() * 100;
        if (enemy.name.toLowerCase().indexOf('wolf') >= 0 &&
                roll < LE.Loot.parameters.hideChance) {
            addMaterial('Wolf Hide', 1);
            drops.push('Wolf Hide');
        }
        if (enemy.name === 'Iron Golem') {
            addMaterial('Iron Ore', 3);
            addMaterial('Copper Ore', 1);
            addMaterial('Rare Ore', 1);
            drops.push('Iron Ore x3', 'Copper Ore', 'Rare Ore');
        }
        if (enemy.name === 'Forest Guardian') {
            addMaterial('Forest Essence', 2);
            drops.push('Forest Essence x2');
        }
        if (enemy.name === 'Ember Dragon') {
            addMaterial('Dragon Scale', 1);
            drops.push('Dragon Scale');
        }
        roll = Math.random() * 100;
        if (roll < LE.Loot.parameters.fangChance) {
            addMaterial('Monster Fang', 1);
            drops.push('Monster Fang');
        }
        if (drops.length > 0) {
            LE.Loot.lastDrop = drops.join(', ');
            $gameParty.gainGold(10 + Math.floor(Math.random() * 20));
            LE.Audio.playCoinLoot();
            $gameScreen.startFlash([255, 220, 120, 120], 10);
        }
    };

    var _damageEnemy = LE.PlayerCombat.damageEnemy;
    LE.PlayerCombat.damageEnemy = function(gameEvent, damage, animationId) {
        var enemy = this.getEnemyData(gameEvent);
        var wasDead = enemy.dead;
        var result = _damageEnemy.call(
            this, gameEvent, damage, animationId
        );
        if (result && !wasDead && enemy.dead) {
            LE.Loot.drop(enemy);
        }
        return result;
    };
})();
