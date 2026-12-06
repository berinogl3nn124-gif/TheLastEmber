/*:
 * @plugindesc The Last Ember - Real-time weapon-based player combat.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Light Attack Damage
 * @desc Base damage for J sword attacks.
 * @default 18
 *
 * @param Heavy Attack Damage
 * @desc Base damage for K heavy attacks.
 * @default 32
 *
 * @param Light Attack Cooldown
 * @desc Frames before another light attack.
 * @default 18
 *
 * @param Heavy Attack Cooldown
 * @desc Frames before another heavy attack.
 * @default 48
 *
 * @param Heavy Stamina Cost
 * @desc Stamina required for a heavy attack.
 * @default 25
 *
 * @help
 * Real-time J/K combat for The Last Ember. Equipped bows, spears, and
 * swords use different attack ranges and animations.
 * Mark map event enemies with:
 * <LEEnemy:Corrupted Wolf>
 * <LEMaxHp:100>
 * <LEAttack:12>
 * Optional: <LEBoss:true>
 *
 * Defeated non-boss enemies respawn after 30 seconds.
 * Bosses stay defeated.
 *
 * Requires LE_Core and LE_Hitbox.
 */

(function() {
    var parameters = PluginManager.parameters('LE_PlayerCombat');
    var lightDamage = Number(parameters['Light Attack Damage'] || 18);
    var heavyDamage = Number(parameters['Heavy Attack Damage'] || 32);
    var lightCooldown = Number(parameters['Light Attack Cooldown'] || 18);
    var heavyCooldown = Number(parameters['Heavy Attack Cooldown'] || 48);
    var heavyCost = Number(parameters['Heavy Stamina Cost'] || 25);
    var enemyRespawnFrames = 30 * 60;
    var silentAnimationIds = {};

    function getSilentAnimationId(animationId) {
        if (!silentAnimationIds[animationId]) {
            var animation = $dataAnimations[animationId];
            if (!animation) {
                throw new Error('Missing attack animation ' + animationId + '.');
            }
            var silentAnimation = JSON.parse(JSON.stringify(animation));
            silentAnimation.id = $dataAnimations.length;
            silentAnimation.timings.forEach(function(timing) {
                timing.se = null;
            });
            $dataAnimations.push(silentAnimation);
            silentAnimationIds[animationId] = silentAnimation.id;
        }
        return silentAnimationIds[animationId];
    }

    window.LE = window.LE || {};
    window.LE.PlayerCombat = window.LE.PlayerCombat || {};
    window.LE.PlayerCombat.parameters = {
        lightDamage: isNaN(lightDamage) ? 18 : lightDamage,
        heavyDamage: isNaN(heavyDamage) ? 32 : heavyDamage,
        lightCooldown: isNaN(lightCooldown) ? 18 : lightCooldown,
        heavyCooldown: isNaN(heavyCooldown) ? 48 : heavyCooldown,
        heavyCost: isNaN(heavyCost) ? 25 : heavyCost
    };

    function getTag(note, name, fallback) {
        if (!note) {
            return fallback;
        }
        var regex = new RegExp('<' + name + ':([^>]+)>', 'i');
        var match = note.match(regex);
        return match ? match[1] : fallback;
    }

    function getEnemyData(eventData, gameEvent) {
        var note = eventData ? eventData.note : '';
        var mapId = $gameMap.mapId();
        var key = mapId + ':' + eventData.id;
        if (!gameEvent._leEnemyStates) {
            gameEvent._leEnemyStates = {};
        }
        if (!gameEvent._leEnemyStates[key]) {
            var maxHp = Number(getTag(note, 'LEMaxHp', 100));
            var experience = Number(getTag(note, 'LEXp', 0));
            gameEvent._leEnemyStates[key] = {
                name: getTag(note, 'LEEnemy', 'Enemy'),
                maxHp: isNaN(maxHp) ? 100 : maxHp,
                hp: isNaN(maxHp) ? 100 : maxHp,
                attack: Number(getTag(note, 'LEAttack', 12)) || 12,
                exp: isNaN(experience) ? 0 : Math.max(0, experience),
                boss: String(getTag(note, 'LEBoss', 'false'))
                    .toLowerCase() === 'true',
                dead: false
            };
            if (gameEvent._leEnemyStates[key].boss) {
                var savedBoss =
                    window.LE.Core.ensureSaveData().bossStates[key];
                if (savedBoss) {
                    gameEvent._leEnemyStates[key].hp = savedBoss.hp;
                    gameEvent._leEnemyStates[key].dead = savedBoss.dead;
                    if (savedBoss.dead) {
                        gameEvent.erase();
                        gameEvent.setOpacity(0);
                    }
                }
            }
        }
        return gameEvent._leEnemyStates[key];
    }

    function saveBossState(gameEvent, enemy) {
        if (!enemy.boss) {
            return;
        }
        var key = $gameMap.mapId() + ':' + gameEvent.eventId();
        window.LE.Core.ensureSaveData().bossStates[key] = {
            hp: enemy.hp,
            maxHp: enemy.maxHp,
            dead: enemy.dead
        };
    }

    function updateEnemyRespawns() {
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) {
            var gameEvent = events[i];
            var timer = gameEvent._leRespawnTimer;
            if (typeof timer !== 'number') {
                continue;
            }
            if (timer > 0) {
                gameEvent._leRespawnTimer--;
            }
            if (gameEvent._leRespawnTimer > 0) {
                continue;
            }

            var eventData = gameEvent.event();
            var enemy = getEnemyData(eventData, gameEvent);
            if (enemy.boss || !enemy.dead) {
                delete gameEvent._leRespawnTimer;
                continue;
            }

            enemy.hp = enemy.maxHp;
            enemy.dead = false;
            gameEvent._erased = false;
            gameEvent.refresh();
            gameEvent.locate(eventData.x, eventData.y);
            gameEvent.setOpacity(255);
            gameEvent.setTransparent(false);
            gameEvent._leAttackCooldown = 0;
            delete gameEvent._leRespawnTimer;
        }
    }

    window.LE.PlayerCombat.getEnemyData =
        function(gameEvent) {
            var eventData = gameEvent.event();
            return getEnemyData(eventData, gameEvent);
        };

    function getWeaponProfile(heavy) {
        var actor = $gameParty && $gameParty.leader();
        var weapon = actor && actor.weapons()[0];
        if (weapon && weapon.wtypeId === 7) {
            return {
                reach: heavy ? 6 : 5,
                animationId: heavy ? 112 : 111,
                targetAnimationId: heavy ? 112 : 111
            };
        }
        if (weapon && weapon.wtypeId === 12) {
            return {
                reach: heavy ? 4 : 3,
                animationId: heavy ? 26 : 11,
                targetAnimationId: heavy ? 27 : 11
            };
        }
        return {
            reach: heavy ? 2 : 1,
            animationId: heavy ? 23 : 6,
            targetAnimationId: heavy ? 24 : 6
        };
    }

    window.LE.PlayerCombat.damageEnemy =
        function(gameEvent, damage, animationId, playHitSound) {
            if (!gameEvent || gameEvent._erased) {
                return false;
            }
            var enemy = this.getEnemyData(gameEvent);
            if (enemy.dead) {
                return false;
            }
            enemy.hp = Math.max(0, enemy.hp - damage);
            saveBossState(gameEvent, enemy);
            gameEvent.requestAnimation(animationId || 6);
            $gameScreen.startFlash([255, 255, 255, 160], 6);
            if (playHitSound !== false) {
                AudioManager.playSe({name: 'Slash2', pan: 0, pitch: 120,
                    volume: 90});
            }
            if (enemy.hp <= 0) {
                enemy.dead = true;
                saveBossState(gameEvent, enemy);
                if (!enemy.boss) {
                    gameEvent._leRespawnTimer = enemyRespawnFrames;
                }
                gameEvent.erase();
                gameEvent.setOpacity(0);
                $gameSwitches.setValue(9, true);
                AudioManager.playSe({name: 'Collapse1', pan: 0, pitch: 100,
                    volume: 90});
            }
            return true;
        };

    window.LE.PlayerCombat.applyAttack =
        function(heavy) {
            var save = window.LE.Core.ensureSaveData();
            var damage = heavy ?
                this.parameters.heavyDamage :
                this.parameters.lightDamage;
            var actor = $gameParty && $gameParty.leader();
            var equipmentAttack = actor ?
                Math.max(0, actor.atk - actor.paramBase(2)) : 0;
            var bonus = save.attack - 10 + equipmentAttack;
            damage = Math.max(1, damage + bonus);

            var facing = $gamePlayer.direction();
            var profile = getWeaponProfile(heavy);
            var reach = profile.reach;
            var events = $gameMap.events();
            var hitCount = 0;

            $gamePlayer.requestAnimation(
                getSilentAnimationId(profile.animationId)
            );
            for (var i = 0; i < events.length; i++) {
                var gameEvent = events[i];
                var eventData = gameEvent.event();
                if (!eventData || !eventData.note ||
                        eventData.note.indexOf('<LEEnemy:') < 0) {
                    continue;
                }
                var enemy = getEnemyData(eventData, gameEvent);
                if (enemy.dead) {
                    continue;
                }
                if (LE.Hitbox.canAttack($gamePlayer, gameEvent,
                        facing, reach) &&
                        LE.Hitbox.canReachLine($gamePlayer, gameEvent,
                            reach)) {
                    this.damageEnemy(
                        gameEvent, damage,
                        getSilentAnimationId(profile.targetAnimationId), false
                    );
                    hitCount++;
                }
            }

            if (hitCount > 0) {
                $gameScreen.startShake(2, 2, 10);
            }
            return hitCount;
        };

    var combatState = {
        lightCooldown: 0,
        heavyCooldown: 0,
        combo: 0,
        comboFrame: 0
    };

    window.LE.PlayerCombat.state = combatState;

    function updateCombat() {
        if (combatState.lightCooldown > 0) {
            combatState.lightCooldown--;
        }
        if (combatState.heavyCooldown > 0) {
            combatState.heavyCooldown--;
        }
        if (combatState.comboFrame > 0) {
            combatState.comboFrame--;
        } else if (combatState.combo !== 0) {
            combatState.combo = 0;
        }

        if (typeof $gameMap === 'undefined' || !$gameMap) {
            return;
        }
        updateEnemyRespawns();
        if ($gameMap.isEventRunning()) {
            return;
        }

        if (LE.Core.isActionKeyTriggered('le_attack') &&
                combatState.lightCooldown === 0) {
            combatState.combo = combatState.comboFrame > 0 ?
                combatState.combo + 1 : 1;
            combatState.combo = Math.min(combatState.combo, 3);
            combatState.comboFrame = 35;
            combatState.lightCooldown =
                window.LE.PlayerCombat.parameters.lightCooldown;

            if (combatState.combo === 3) {
                LE.PlayerCombat.applyAttack(true);
                LE.Audio.playStaticSe('PlayerContinuousSlashes');
            } else {
                LE.PlayerCombat.applyAttack(false);
                LE.Audio.playStaticSe('PlayerSingleSlash',
                    100 + combatState.combo * 8);
            }
        }

        if (LE.Core.isActionKeyTriggered('le_heavy') &&
                combatState.heavyCooldown === 0) {
            var save = LE.Core.ensureSaveData();
            if (save.stamina >=
                    window.LE.PlayerCombat.parameters.heavyCost) {
                save.stamina -=
                    window.LE.PlayerCombat.parameters.heavyCost;
                combatState.heavyCooldown =
                    window.LE.PlayerCombat.parameters.heavyCooldown;
                LE.PlayerCombat.applyAttack(true);
                LE.Audio.playStaticSe('PlayerContinuousSlashes');
            } else {
                AudioManager.playSe({name: 'Buzzer1', pan: 0, pitch: 100,
                    volume: 70});
            }
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        updateCombat();
    };
})();
