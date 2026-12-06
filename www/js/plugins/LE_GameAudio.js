/*:
 * @plugindesc The Last Ember - Custom sound effects and title music.
 * @author Copilot
 * @help Maps the supplied sound effects to their matching game events.
 * Requires LE_MissionTitle.
 */
(function() {
    window.LE = window.LE || {};
    window.LE.Audio = {
        playbackGeneration: 0,
        pendingPortalMapId: null,
        playSe: function(name) {
            AudioManager.playSe({
                name: name,
                pan: 0,
                pitch: 100,
                volume: 90
            });
            var buffers = AudioManager._seBuffers;
            return buffers[buffers.length - 1];
        },
        playStaticSe: function(name, pitch) {
            AudioManager.playStaticSe({
                name: name,
                pan: 0,
                pitch: typeof pitch === 'number' ? pitch : 100,
                volume: 90
            });
        },
        playCoinLoot: function() {
            var dropBuffer = this.playSe('DropCoins');
            var generation = this.playbackGeneration;
            if (!dropBuffer ||
                    typeof dropBuffer.addStopListener !== 'function') {
                throw new Error('Unable to play the coin-drop sound effect.');
            }
            dropBuffer.addStopListener(function() {
                if (LE.Audio.playbackGeneration === generation) {
                    LE.Audio.playSe('FoundCoins');
                }
            });
        },
        playPendingPortalSpawn: function(mapId) {
            if (this.pendingPortalMapId !== mapId) {
                return;
            }
            this.pendingPortalMapId = null;
            this.playSe('PortalSpawn');
        }
    };

    var _AudioManager_stopSe = AudioManager.stopSe;
    AudioManager.stopSe = function() {
        LE.Audio.playbackGeneration++;
        _AudioManager_stopSe.call(this);
    };

    function stopAllSe() {
        AudioManager.stopSe();
        AudioManager._staticBuffers.forEach(function(buffer) {
            buffer.stop();
        });
    }

    var _AudioManager_playSe = AudioManager.playSe;
    AudioManager.playSe = function(se) {
        if (se && se.name) {
            stopAllSe();
        }
        _AudioManager_playSe.call(this, se);
    };

    var _AudioManager_playStaticSe = AudioManager.playStaticSe;
    AudioManager.playStaticSe = function(se) {
        if (se && se.name) {
            stopAllSe();
        }
        _AudioManager_playStaticSe.call(this, se);
    };

    var _Game_Player_performTransfer =
        Game_Player.prototype.performTransfer;
    Game_Player.prototype.performTransfer = function() {
        var wasTransferring = this.isTransferring();
        var sourceMapId = $gameMap.mapId();
        var destinationMapId = this._newMapId;
        var suppressPortalSound = this._leSuppressPortalSpawnSound;
        this._leSuppressPortalSpawnSound = false;
        _Game_Player_performTransfer.call(this);
        if (!wasTransferring ||
                $gameMap.mapId() !== destinationMapId) {
            return;
        }
        if (sourceMapId === 0 && destinationMapId === 2) {
            var save = LE.Core.ensureSaveData();
            if (!save.chapter1IntroPlayed) {
                save.chapter1IntroPlayed = true;
                LE.Audio.playSe('Chapter1Intro');
            }
            return;
        }
        if (suppressPortalSound || sourceMapId <= 0) {
            return;
        }
        var pendingTitle = LE.MissionTitle.pending;
        if (pendingTitle && pendingTitle.mapId === destinationMapId) {
            LE.Audio.pendingPortalMapId = destinationMapId;
        } else {
            LE.Audio.playSe('PortalSpawn');
        }
    };

    var _Game_Player_update = Game_Player.prototype.update;
    Game_Player.prototype.update = function(sceneActive) {
        var wasMoving = this.isMoving();
        _Game_Player_update.call(this, sceneActive);
        if (!this.isDashing()) {
            this._leDashSoundPlayed = false;
        } else if (sceneActive && !wasMoving && this.isMoving() &&
                !this._leDashSoundPlayed) {
            this._leDashSoundPlayed = true;
            LE.Audio.playStaticSe('PlayerDash');
        }
    };

    var _Game_Event_start = Game_Event.prototype.start;
    Game_Event.prototype.start = function() {
        var wasStarting = this._starting;
        _Game_Event_start.call(this);
        var eventData = this.event();
        if (!wasStarting && this._starting &&
                !this._leChestRewardSoundPlayed && eventData &&
                /chest|treasure/i.test(eventData.name)) {
            this._leChestRewardSoundPlayed = true;
            LE.Audio.playSe('ChestReward');
        }
    };

    Scene_Title.prototype.playTitleMusic = function() {
        AudioManager.playBgm({
            name: 'IndexMusicBackground',
            pan: 0,
            pitch: 100,
            volume: 90
        });
        AudioManager.stopBgs();
        AudioManager.stopMe();
    };

    SoundManager.playCursor = function() {
        LE.Audio.playSe('SelectButton');
    };

    SoundManager.playOk = function() {
        LE.Audio.playSe('ButtonClick');
    };

    SoundManager.playCancel = function() {
        LE.Audio.playSe('BackButton');
    };

    SoundManager.playBuzzer = function() {
        LE.Audio.playSe('NotSucceed');
    };
})();
