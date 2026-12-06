/*:
 * @plugindesc The Last Ember - Experience, levels, and skill points.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Provides LV/XP growth and persistent stat progression.
 * Requires LE_Core.
 */
(function() {
    window.LE = window.LE || {};
    window.LE.Progression = {
        gainExp: function(amount) {
            var save = LE.Core.ensureSaveData();
            save.experience += amount;
            var needed = save.level * 100;
            var levels = 0;
            while (save.experience >= needed) {
                save.experience -= needed;
                save.level++;
                levels++;
                needed = save.level * 100;
                save.maxStamina += 5;
                save.attack += 2;
                save.defense += 1;
                save.skillPoints++;
            }
            if (levels > 0) {
                save.stamina = save.maxStamina;
                var actor = $gameParty.leader();
                if (actor) {
                    actor.addParam(0, 12 * levels);
                    save.maxHp = actor.mhp;
                    save.hp = actor.mhp;
                    actor.setHp(save.hp);
                } else {
                    save.maxHp += 12 * levels;
                    save.hp = save.maxHp;
                }
                $gameScreen.startFlash([255, 230, 120, 180], 20);
                AudioManager.playSe({name: 'Powerup', pan: 0, pitch: 100,
                    volume: 90});
            }
        }
    };
})();
