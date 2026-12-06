/*:
 * @plugindesc The Last Ember - Lyra companion behavior.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Lyra follows Kael and periodically heals the party after unlocking.
 * Requires LE_Core.
 */
(function() {
    window.LE = window.LE || {};
    window.LE.Companion = {
        unlocked: false,
        healCooldown: 0
    };

    function villagersFound(save) {
        var quest = save.quests && save.quests.main2;
        var objective = LE.Quests &&
            LE.Quests.definitions.main2.objectives.villagers;
        var target = objective ? objective.target : 3;
        return !!quest && !!quest.objectives &&
            quest.objectives.villagers >= target;
    }

    function setPartyFollowing(following) {
        if (!$gameParty) {
            return;
        }
        var hasLyra = $gameParty.members().some(function(actor) {
            return actor.actorId() === 2;
        });
        if (following && !hasLyra) {
            $gameParty.addActor(2);
        } else if (!following && hasLyra) {
            $gameParty.removeActor(2);
        }
        if ($gamePlayer && $gamePlayer.followers()) {
            $gamePlayer.followers().refresh();
        }
    }

    window.LE.Companion.unlock = function() {
        var save = LE.Core.ensureSaveData();
        var newlyUnlocked = !save.lyraUnlocked;
        LE.Companion.unlocked = true;
        save.lyraUnlocked = true;
        if (newlyUnlocked) {
            save.lyraFollowing = true;
        }
        if (villagersFound(save)) {
            save.lyraFollowing = false;
        }
        setPartyFollowing(!!save.lyraFollowing);
    };

    window.LE.Companion.stopFollowing = function() {
        var save = LE.Core.ensureSaveData();
        save.lyraFollowing = false;
        setPartyFollowing(false);
    };

    function updateLyra() {
        var save = LE.Core.ensureSaveData();
        if (!LE.Companion.unlocked && save.lyraUnlocked) {
            LE.Companion.unlocked = true;
        }
        if (!LE.Companion.unlocked || !save.lyraFollowing ||
                $gameMap.isEventRunning()) {
            return;
        }
        if (LE.Companion.healCooldown > 0) {
            LE.Companion.healCooldown--;
            return;
        }
        var leader = $gameParty.leader();
        if (leader && leader.hp < leader.mhp * 0.35) {
            leader.gainHp(Math.floor(leader.mhp * 0.15));
            LE.Companion.healCooldown = 600;
            $gamePlayer.requestAnimation(42);
            AudioManager.playSe({name: 'Heal1', pan: 0, pitch: 100,
                volume: 90});
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        updateLyra();
    };

    var _DataManager_extractSaveContents =
        DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _DataManager_extractSaveContents.call(this, contents);
        var save = LE.Core.ensureSaveData();
        LE.Companion.unlocked = !!save.lyraUnlocked;
        if (villagersFound(save)) {
            save.lyraFollowing = false;
        }
        setPartyFollowing(!!save.lyraUnlocked && !!save.lyraFollowing);
    };
})();
