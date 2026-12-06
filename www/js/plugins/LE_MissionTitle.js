/*:
 * @plugindesc The Last Ember - First-entry chapter and mission title cards.
 * @author Copilot
 * @help Shows a black title card and plays MissionTitle as a sound effect the
 * first time each main or side mission map is entered in a save file.
 * Requires LE_Core and LE_QuestSystem.
 */
(function() {
    var missionMaps = {
        1: {quest: 'main1', chapter: 1, type: 'MAIN MISSION'},
        3: {quest: 'main2', chapter: 2, type: 'MAIN MISSION'},
        4: {quest: 'main3', chapter: 3, type: 'MAIN MISSION'},
        5: {quest: 'main4', chapter: 4, type: 'MAIN MISSION'},
        6: {quest: 'main5', chapter: 5, type: 'MAIN MISSION'},
        7: {quest: 'main6', chapter: 6, type: 'MAIN MISSION'},
        9: {quest: 'side1', chapter: 1, type: 'SIDE MISSION'},
        10: {quest: 'side2', chapter: 2, type: 'SIDE MISSION'},
        11: {quest: 'side3', chapter: 3, type: 'SIDE MISSION'},
        12: {quest: 'side4', chapter: 4, type: 'SIDE MISSION'},
        13: {quest: 'side5', chapter: 5, type: 'SIDE MISSION'},
        14: {quest: 'side6', chapter: 6, type: 'SIDE MISSION'},
        15: {quest: 'princess', chapter: 4, type: 'SIDE MISSION'}
    };
    var soundName = 'MissionTitle';
    var fadeFrames = 36;

    function titleForMap(mapId) {
        var mission = missionMaps[mapId];
        if (!mission) {
            return null;
        }
        var definition = LE.Quests.definitions[mission.quest];
        if (!definition) {
            throw new Error('Missing mission title definition: ' +
                mission.quest);
        }
        return {
            mapId: mapId,
            chapter: mission.chapter,
            type: mission.type,
            name: definition.name
        };
    }

    function drawTitle(title) {
        var bitmap = new Bitmap(Graphics.width, Graphics.height);
        var colors = LE.UITheme.colors;
        bitmap.fillRect(0, 0, Graphics.width, Graphics.height, '#000000');
        bitmap.fontFace = 'GameFont';
        bitmap.textColor = colors.accent;
        bitmap.fontSize = 20;
        bitmap.drawText('CHAPTER ' + title.chapter, 40,
            Graphics.height / 2 - 66, Graphics.width - 80, 28, 'center');
        bitmap.fillRect(Graphics.width / 2 - 44,
            Graphics.height / 2 - 27, 88, 2, colors.accent);
        bitmap.textColor = colors.muted;
        bitmap.fontSize = 13;
        bitmap.drawText(title.type, 40, Graphics.height / 2 - 12,
            Graphics.width - 80, 20, 'center');
        bitmap.textColor = colors.text;
        bitmap.fontSize = 36;
        bitmap.drawText(title.name.toUpperCase(), 40,
            Graphics.height / 2 + 13, Graphics.width - 80, 56, 'center');
        return new Sprite(bitmap);
    }

    function startTitle(scene, title) {
        var state = {
            audioFinished: false,
            fadeFrame: 0,
            sprite: drawTitle(title)
        };
        scene._leMissionTitle = state;
        scene.addChild(state.sprite);
        AudioManager.playSe({
            name: soundName,
            pan: 0,
            pitch: 100,
            volume: 90
        });
        var buffers = AudioManager._seBuffers;
        var buffer = buffers[buffers.length - 1];
        if (!buffer || typeof buffer.addStopListener !== 'function') {
            throw new Error('Unable to start the mission title sound effect.');
        }
        buffer.addStopListener(function() {
            state.audioFinished = true;
        });
    }

    function updateTitle(scene) {
        var state = scene._leMissionTitle;
        if (!state || !state.audioFinished) {
            return;
        }
        state.fadeFrame++;
        state.sprite.opacity = Math.max(
            0, 255 * (1 - state.fadeFrame / fadeFrames)
        );
        if (state.fadeFrame >= fadeFrames) {
            scene.removeChild(state.sprite);
            scene._leMissionTitle = null;
            if (LE.MissionTitle.bgmDeferredMapId === $gameMap.mapId()) {
                LE.MissionTitle.bgmDeferredMapId = null;
                LE.Audio.playPendingPortalSpawn($gameMap.mapId());
                $gameMap.autoplay();
            }
        }
    }

    var _Game_Map_setup = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function(mapId) {
        _Game_Map_setup.call(this, mapId);
        var title = titleForMap(mapId);
        if (!title) {
            return;
        }
        var save = LE.Core.ensureSaveData();
        if (!save.missionTitleSeenMaps ||
                typeof save.missionTitleSeenMaps !== 'object') {
            save.missionTitleSeenMaps = {};
        }
        if (save.missionTitleSeenMaps[mapId]) {
            return;
        }
        save.missionTitleSeenMaps[mapId] = true;
        window.LE.MissionTitle = {pending: title};
    };

    window.LE = window.LE || {};
    window.LE.MissionTitle = window.LE.MissionTitle || {
        bgmDeferredMapId: null,
        pending: null
    };

    var _Game_Map_autoplay = Game_Map.prototype.autoplay;
    Game_Map.prototype.autoplay = function() {
        var pending = LE.MissionTitle.pending;
        if (pending && pending.mapId === this.mapId()) {
            AudioManager.stopBgm();
            LE.MissionTitle.bgmDeferredMapId = this.mapId();
            if ($dataMap.autoplayBgs) {
                AudioManager.playBgs($dataMap.bgs);
            }
            return;
        }
        _Game_Map_autoplay.call(this);
    };

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        if (!this._leMissionTitle && LE.MissionTitle.pending &&
                LE.MissionTitle.pending.mapId === $gameMap.mapId()) {
            startTitle(this, LE.MissionTitle.pending);
            LE.MissionTitle.pending = null;
        }
        if (this._leMissionTitle) {
            updateTitle(this);
            return;
        }
        _Scene_Map_updateMain.call(this);
    };

    var _Scene_Map_isSceneChangeOk = Scene_Map.prototype.isSceneChangeOk;
    Scene_Map.prototype.isSceneChangeOk = function() {
        return !this._leMissionTitle &&
            _Scene_Map_isSceneChangeOk.call(this);
    };

    var _Scene_Map_isMapTouchOk = Scene_Map.prototype.isMapTouchOk;
    Scene_Map.prototype.isMapTouchOk = function() {
        return !this._leMissionTitle &&
            _Scene_Map_isMapTouchOk.call(this);
    };
})();
