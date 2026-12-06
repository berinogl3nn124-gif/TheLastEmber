/*:
 * @plugindesc The Last Ember - Real-time enemy detection, chase, and attacks.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Detection Range
 * @desc Tiles at which an LEEnemy event detects the player.
 * @default 6
 *
 * @param Attack Cooldown
 * @desc Frames between enemy attacks.
 * @default 75
 *
 * @param Return Range
 * @desc Distance before an enemy returns to its original position.
 * @default 10
 *
 * @help
 * Enemy event tags are read from LE_PlayerCombat.
 *
 * <LEEnemy:Corrupted Wolf>
 * <LEMaxHp:100>
 * <LEAttack:12>
 * <LEBoss:true>
 *
 * Requires LE_Core and LE_PlayerCombat.
 */

(function() {
    var parameters = PluginManager.parameters('LE_EnemyAI');
    var detectionRange = Number(parameters['Detection Range'] || 6);
    var attackCooldown = Number(parameters['Attack Cooldown'] || 75);
    var returnRange = Number(parameters['Return Range'] || 10);

    window.LE = window.LE || {};
    window.LE.EnemyAI = window.LE.EnemyAI || {};
    window.LE.EnemyAI.parameters = {
        detectionRange: isNaN(detectionRange) ? 6 : detectionRange,
        attackCooldown: isNaN(attackCooldown) ? 75 : attackCooldown,
        returnRange: isNaN(returnRange) ? 10 : returnRange
    };

    function getEnemyEvent(event) {
        var eventData = event.event();
        if (!eventData || !eventData.note ||
                eventData.note.indexOf('<LEEnemy:') < 0) {
            return null;
        }
        if (!LE.PlayerCombat || !LE.PlayerCombat.getEnemyData) {
            return null;
        }
        return eventData;
    }

    function damagePlayer(enemy) {
        if ($gamePlayer._leInvulnerable) {
            return false;
        }

        var actor = $gameParty.leader();
        if (!actor) {
            return false;
        }
        var damage = Math.max(1, enemy.attack - actor.def);
        actor.gainHp(-damage);
        actor.performMapDamage();
        $gameScreen.startFlash([255, 96, 96, 160], 8);
        $gameScreen.startShake(4, 2, 12);
        $gamePlayer.moveAwayFromCharacter(
            $gamePlayer._leLastAttacker || $gamePlayer
        );
        AudioManager.playSe({name: 'Damage3', pan: 0, pitch: 100,
            volume: 90});
        return true;
    }

    function updateEnemy(event) {
        if (event._erased) {
            return;
        }
        var eventData = getEnemyEvent(event);
        if (!eventData) {
            return;
        }

        var enemy = LE.PlayerCombat.getEnemyData(event);
        if (enemy.dead) {
            return;
        }

        if (typeof event._leOriginX === 'undefined') {
            event._leOriginX = event.x;
            event._leOriginY = event.y;
        }
        if (typeof event._leAttackCooldown === 'undefined') {
            event._leAttackCooldown = 0;
        }
        if (event._leAttackCooldown > 0) {
            event._leAttackCooldown--;
        }

        var dx = $gamePlayer.x - event.x;
        var dy = $gamePlayer.y - event.y;
        var distance = Math.abs(dx) + Math.abs(dy);
        var originDistance = LE.Hitbox.tileDistance(
            event.x, event.y, event._leOriginX, event._leOriginY
        );

        if (originDistance > LE.EnemyAI.parameters.returnRange) {
            event.moveTowardCharacter({
                x: event._leOriginX,
                y: event._leOriginY
            });
            return;
        }

        if (distance <= LE.EnemyAI.parameters.detectionRange) {
            if (distance <= 1) {
                event.turnTowardCharacter($gamePlayer);
                if ((!enemy.boss || enemy.name === 'Corrupted Wolf') &&
                        event._leAttackCooldown === 0) {
                    event._leAttackCooldown =
                        LE.EnemyAI.parameters.attackCooldown;
                    $gamePlayer._leLastAttacker = event;
                    event.requestAnimation(16);
                    damagePlayer(enemy);
                }
            } else if (!event.isMoving()) {
                event.moveTowardCharacter($gamePlayer);
            }
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        if ($gameMap && !$gameMap.isEventRunning()) {
            var events = $gameMap.events();
            for (var i = 0; i < events.length; i++) {
                updateEnemy(events[i]);
            }
        }
    };
})();
