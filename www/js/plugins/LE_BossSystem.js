/*:
 * @plugindesc The Last Ember - Boss phases and telegraph warnings.
 * @author Copilot
 * @version 1.0.0
 *
 * @help
 * Mark a map event as a boss with <LEBoss:true>.
 * Bosses use distinct telegraphed attacks and become stronger below half HP.
 * Requires LE_EnemyAI and LE_PlayerCombat.
 */

(function() {
    window.LE = window.LE || {};
    window.LE.BossSystem = {
        activeBoss: null
    };

    var attackProfiles = {
        'Forest Guardian': {
            cooldown: 200, windup: 36, range: 2, shape: 'area',
            multiplier: 0.8, animationId: 86,
            warningColor: [80, 190, 96, 110]
        },
        'Iron Golem': {
            cooldown: 230, windup: 48, range: 2, shape: 'area',
            multiplier: 1.5, animationId: 78,
            warningColor: [190, 140, 80, 120]
        },
        'Fallen Knight': {
            cooldown: 170, windup: 30, range: 4, shape: 'line',
            multiplier: 1.2, animationId: 16,
            warningColor: [180, 180, 210, 110]
        },
        'Ember Dragon': {
            cooldown: 220, windup: 54, range: 4, shape: 'area',
            multiplier: 1.4, animationId: 78,
            warningColor: [255, 120, 40, 120]
        },
        'The Hollow King': {
            cooldown: 190, windup: 42, range: 3, shape: 'area',
            multiplier: 1.6, animationId: 93,
            warningColor: [160, 70, 190, 130]
        }
    };

    function isInAttackRange(event, profile) {
        var dx = $gamePlayer.x - event.x;
        var dy = $gamePlayer.y - event.y;
        if (profile.shape === 'line') {
            var direction = event.direction();
            return direction === 2 ? dx === 0 && dy > 0 &&
                    dy <= profile.range :
                direction === 4 ? dy === 0 && dx < 0 &&
                    -dx <= profile.range :
                direction === 6 ? dy === 0 && dx > 0 &&
                    dx <= profile.range :
                direction === 8 ? dx === 0 && dy < 0 &&
                    -dy <= profile.range : false;
        }
        return LE.Hitbox.tileDistance(
            event.x, event.y, $gamePlayer.x, $gamePlayer.y
        ) <= profile.range;
    }

    function resolveAttack(event, enemy, profile) {
        if (!isInAttackRange(event, profile) ||
                $gamePlayer._leInvulnerable) {
            return;
        }
        var actor = $gameParty.leader();
        if (!actor) {
            return;
        }
        var phaseMultiplier = event._leBossPhase === 2 ? 1.25 : 1;
        var damage = Math.max(1, Math.floor(
            enemy.attack * profile.multiplier * phaseMultiplier
        ));
        actor.gainHp(-damage);
        actor.performMapDamage();
        $gamePlayer._leLastAttacker = event;
        $gamePlayer.moveAwayFromCharacter(event);
        $gameScreen.startFlash([255, 72, 72, 140], 8);
        $gameScreen.startShake(5, 3, 14);
        AudioManager.playSe({name: 'Damage3', pan: 0, pitch: 90,
            volume: 90});
    }

    function updateBoss(event) {
        var enemy = LE.PlayerCombat.getEnemyData(event);
        if (!enemy.boss || enemy.dead) {
            return;
        }
        var profile = attackProfiles[enemy.name];
        if (!profile) {
            return;
        }
        if (typeof event._leBossAttackCooldown === 'undefined') {
            event._leBossAttackCooldown = 0;
        }
        if (typeof event._leBossWindup === 'undefined') {
            event._leBossWindup = 0;
        }

        var ratio = enemy.hp / enemy.maxHp;
        var phase = ratio <= 0.5 ? 2 : 1;
        event._leBossPhase = phase;
        var distance = LE.Hitbox.tileDistance(
            event.x, event.y, $gamePlayer.x, $gamePlayer.y
        );
        if (distance > 8) {
            return;
        }

        if (LE.BossSystem.activeBoss !== enemy) {
            LE.BossSystem.activeBoss = enemy;
            AudioManager.playSe({name: 'Scream', pan: 0, pitch: 80,
                volume: 90});
        }

        if (event._leBossAttackCooldown > 0) {
            event._leBossAttackCooldown--;
        }
        if (event._leBossWindup > 0) {
            event._leBossWindup--;
            if (event._leBossWindup === 0) {
                resolveAttack(event, enemy, profile);
            }
            return;
        }

        if (event._leBossAttackCooldown <= 0 &&
                distance <= profile.range) {
            event._leBossWindup = profile.windup;
            event._leBossAttackCooldown = profile.cooldown;
            event.requestAnimation(profile.animationId);
            $gameScreen.startFlash(profile.warningColor, 8);
            AudioManager.playSe({name: 'Darkness5', pan: 0, pitch: 90,
                volume: 80});
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        if ($gameMap && !$gameMap.isEventRunning()) {
            var events = $gameMap.events();
            for (var i = 0; i < events.length; i++) {
                var eventData = events[i].event();
                if (eventData && eventData.note &&
                        eventData.note.indexOf('<LEBoss:true>') >= 0) {
                    updateBoss(events[i]);
                }
            }
        }
    };
})();
