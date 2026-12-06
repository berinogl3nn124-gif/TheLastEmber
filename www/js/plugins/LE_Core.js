/*:
 * @plugindesc The Last Ember - Core action RPG state, input, and save foundation.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Max Stamina
 * @desc Starting stamina used by dodge and action skills.
 * @default 100
 *
 * @param Stamina Regen
 * @desc Stamina restored per 60 Hz update tick.
 * @default 1
 *
 * @param Debug Mode
 * @desc Enable foundation diagnostics in the browser console.
 * @default false
 *
 * @param Interaction Radius
 * @desc Maximum tile distance for interaction prompts.
 * @default 1
 *
 * @help
 * Foundation plugin for THE LAST EMBER.
 * Loads after Community_Basic and before action combat plugins.
 * Long message lines wrap at word boundaries to stay inside the text window.
 *
 * Registered action names:
 * le_interact, le_inventory, le_attack, le_heavy,
 * le_skill1, le_skill2, le_skill3, le_dodge
 */

(function() {
    var parameters = PluginManager.parameters('LE_Core');
    var maxStamina = Number(parameters['Max Stamina'] || 100);
    var staminaRegen = Number(parameters['Stamina Regen'] || 1);
    var debugMode = String(parameters['Debug Mode'] || 'false').toLowerCase();
    var interactionRadius = Number(parameters['Interaction Radius'] || 1);
    var storyIntroSwitchId = 10;

    function log(message) {
        if (debugMode === 'true' && window.console) {
            console.log('[LE_Core] ' + message);
        }
    }

    window.LE = window.LE || {};
    window.LE.Core = window.LE.Core || {};

    window.LE.Core.parameters = {
        maxStamina: isNaN(maxStamina) ? 100 : maxStamina,
        staminaRegen: isNaN(staminaRegen) ? 1 : staminaRegen,
        interactionRadius: isNaN(interactionRadius) ? 1 : interactionRadius
    };

    window.LE.Core.createSaveData = function() {
        return {
            version: 1,
            chapter: 1,
            chapter1IntroPlayed: false,
            emberFragments: 0,
            emberFragmentKeys: {},
            endingChoice: '',
            worldMapUnlocked: false,
            lyraSideQuestComplete: false,
            lyraUnlocked: false,
            lyraFollowing: false,
            level: 1,
            experience: 0,
            hp: 100,
            maxHp: 100,
            stamina: this.parameters.maxStamina,
            maxStamina: this.parameters.maxStamina,
            attack: 10,
            defense: 5,
            skillPoints: 0,
            skillLevels: {},
            inventory: {},
            inventoryPartyMigrationVersion: 0,
            equipment: {
                weapon: null,
                shield: null,
                head: null,
                body: null,
                accessory: null
            },
            weaponsOwned: [],
            quests: {},
            questEvents: {},
            gatheringNodes: {},
            unlockedSkills: [],
            bossStates: {}
        };
    };

    window.LE.Core.ensureSaveData = function() {
        var migrateFragments = false;
        var migrateLyraFollowing = false;
        if (!window.LE.save) {
            window.LE.save = window.LE.Core.createSaveData();
        } else {
            migrateFragments =
                typeof window.LE.save.emberFragmentKeys === 'undefined';
            migrateLyraFollowing =
                typeof window.LE.save.lyraFollowing === 'undefined';
            var defaults = window.LE.Core.createSaveData();
            for (var key in defaults) {
                if (Object.prototype.hasOwnProperty.call(defaults, key) &&
                        typeof window.LE.save[key] === 'undefined') {
                    window.LE.save[key] = defaults[key];
                }
            }
            if (migrateLyraFollowing) {
                window.LE.save.lyraFollowing =
                    !!window.LE.save.lyraUnlocked;
            }
            if (!window.LE.save.inventory) {
                window.LE.save.inventory = {};
            }
            if (!window.LE.save.equipment) {
                window.LE.save.equipment = defaults.equipment;
            }
            if (!window.LE.save.quests) {
                window.LE.save.quests = {};
            }
            if (!window.LE.save.bossStates) {
                window.LE.save.bossStates = {};
            }
            if (!window.LE.save.questEvents) {
                window.LE.save.questEvents = {};
            }
            if (!window.LE.save.emberFragmentKeys) {
                window.LE.save.emberFragmentKeys = {};
            }
            if (!window.LE.save.skillLevels) {
                window.LE.save.skillLevels = {};
            }
            if (!window.LE.save.gatheringNodes) {
                window.LE.save.gatheringNodes = {};
            }
            if (migrateFragments) {
                var legacyCount = Math.min(
                    5, Math.max(0, Number(window.LE.save.emberFragments) || 0)
                );
                if (window.LE.save.chapter >= 6 ||
                        (window.LE.save.quests.main6 &&
                        window.LE.save.quests.main6.status === 'complete')) {
                    legacyCount = 5;
                }
                var fragmentKeys = [
                    'ashwood', 'forest', 'mine', 'kingdom', 'castle'
                ];
                for (var i = 0; i < legacyCount; i++) {
                    window.LE.save.emberFragmentKeys[fragmentKeys[i]] = true;
                }
            }
        }
        var save = window.LE.save;
        if (save.inventoryPartyMigrationVersion < 1 &&
                window.$gameParty && window.$dataItems &&
                window.$dataWeapons && window.$dataArmors) {
            var databaseItems = [
                window.$dataItems,
                window.$dataWeapons,
                window.$dataArmors
            ];
            var legacyNames = Object.keys(save.inventory);
            for (var legacyIndex = 0;
                    legacyIndex < legacyNames.length;
                    legacyIndex++) {
                var legacyName = legacyNames[legacyIndex];
                var legacyItem = null;
                for (var databaseIndex = 0;
                        databaseIndex < databaseItems.length &&
                        !legacyItem;
                        databaseIndex++) {
                    var database = databaseItems[databaseIndex];
                    for (var itemIndex = 1;
                            itemIndex < database.length;
                            itemIndex++) {
                        if (database[itemIndex] &&
                                database[itemIndex].name === legacyName) {
                            legacyItem = database[itemIndex];
                            break;
                        }
                    }
                }
                var legacyCount = Math.floor(
                    Number(save.inventory[legacyName]) || 0
                );
                if (legacyItem && legacyCount > 0) {
                    window.$gameParty.gainItem(legacyItem, legacyCount);
                    if (databaseItems[1].indexOf(legacyItem) >= 0 &&
                            save.weaponsOwned.indexOf(legacyName) < 0) {
                        save.weaponsOwned.push(legacyName);
                    }
                    delete save.inventory[legacyName];
                }
            }
            save.inventoryPartyMigrationVersion = 1;
        }
        return window.LE.save;
    };

    window.LE.Core.addEmberFragment = function(key) {
        var fragmentKeys = [
            'ashwood', 'forest', 'mine', 'kingdom', 'castle'
        ];
        if (fragmentKeys.indexOf(key) < 0) {
            throw new Error('Unknown Ember Fragment: ' + key);
        }
        var save = this.ensureSaveData();
        if (save.emberFragmentKeys[key]) {
            return false;
        }
        save.emberFragmentKeys[key] = true;
        save.emberFragments++;
        save.inventory['Ember Fragment'] =
            (save.inventory['Ember Fragment'] || 0) + 1;
        return true;
    };

    window.LE.Core.hasAllEmberFragments = function() {
        var save = this.ensureSaveData();
        var fragmentKeys = [
            'ashwood', 'forest', 'mine', 'kingdom', 'castle'
        ];
        for (var i = 0; i < fragmentKeys.length; i++) {
            if (!save.emberFragmentKeys[fragmentKeys[i]]) {
                return false;
            }
        }
        return true;
    };

    window.LE.Core.bindKeys = function() {
        Input.keyMapper[87] = 'le_up';
        Input.keyMapper[65] = 'le_left';
        Input.keyMapper[83] = 'le_down';
        Input.keyMapper[68] = 'le_right';
        Input.keyMapper[74] = 'le_attack';
        Input.keyMapper[75] = 'le_heavy';
        Input.keyMapper[32] = 'le_dodge';
        Input.keyMapper[69] = 'le_interact';
        Input.keyMapper[73] = 'le_inventory';
        Input.keyMapper[49] = 'le_skill1';
        Input.keyMapper[50] = 'le_skill2';
        Input.keyMapper[51] = 'le_skill3';
        log('WASD/action key bindings registered');
    };

    window.LE.Core.bindKeys();

    window.LE.Core._keyPressed = {};
    window.LE.Core._keyTriggered = {};
    window.LE.Core._virtualKeyPressed = {};
    window.LE.Core._virtualKeyTriggered = {};
    window.LE.Core._keyCodeMap = {
        87: 'le_up',
        65: 'le_left',
        83: 'le_down',
        68: 'le_right',
        74: 'le_attack',
        75: 'le_heavy',
        32: 'le_dodge',
        69: 'le_interact',
        73: 'le_inventory',
        49: 'le_skill1',
        50: 'le_skill2',
        51: 'le_skill3'
    };

    window.LE.Core._keyFrameUpdate = function() {
        for (var key in window.LE.Core._keyTriggered) {
            if (Object.prototype.hasOwnProperty.call(
                    window.LE.Core._keyTriggered, key)) {
                window.LE.Core._keyTriggered[key] = false;
            }
        }
    };

    window.LE.Core.setVirtualKey = function(name, pressed) {
        var value = !!pressed;
        var movementKey = name === 'le_up' || name === 'le_down' ||
            name === 'le_left' || name === 'le_right';
        if (value && !movementKey && !this._virtualKeyPressed[name]) {
            this._virtualKeyTriggered[name] = true;
        }
        this._virtualKeyPressed[name] = value;
    };

    window.LE.Core.releaseVirtualKeys = function() {
        this._virtualKeyPressed = {};
        this._virtualKeyTriggered = {};
    };

    if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('keydown', function(event) {
            var name = window.LE.Core._keyCodeMap[event.keyCode];
            if (name) {
                window.LE.Core.lastKeyCode = event.keyCode;
                window.LE.Core.lastKeyName = name;
                if (!window.LE.Core._keyPressed[name]) {
                    window.LE.Core._keyTriggered[name] = true;
                }
                window.LE.Core._keyPressed[name] = true;
                if (event.keyCode === 32 || event.keyCode === 74 ||
                        event.keyCode === 75 || event.keyCode === 69 ||
                        event.keyCode === 73 || event.keyCode === 49 ||
                        event.keyCode === 50 || event.keyCode === 51) {
                    event.preventDefault();
                }
            }
        }, false);

        window.addEventListener('keyup', function(event) {
            var name = window.LE.Core._keyCodeMap[event.keyCode];
            if (name) {
                window.LE.Core._keyPressed[name] = false;
            }
        }, false);

        window.addEventListener('blur', function() {
            window.LE.Core._keyPressed = {};
            window.LE.Core._keyTriggered = {};
            window.LE.Core.releaseVirtualKeys();
        }, false);
    }

    var _DataManager_createGameObjects =
        DataManager.createGameObjects;
    DataManager.createGameObjects = function() {
        _DataManager_createGameObjects.call(this);
        window.LE.save = window.LE.Core.createSaveData();
        log('new game action-RPG state initialized');
    };

    var _DataManager_makeSaveContents =
        DataManager.makeSaveContents;
    DataManager.makeSaveContents = function() {
        var contents = _DataManager_makeSaveContents.call(this);
        window.LE.Core.ensureSaveData();
        contents.leSave = window.LE.save;
        return contents;
    };

    var _DataManager_extractSaveContents =
        DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _DataManager_extractSaveContents.call(this, contents);
        window.LE.save = contents.leSave ?
            contents.leSave : window.LE.Core.createSaveData();
        window.LE.Core.ensureSaveData();
        log('saved action-RPG state restored');
    };

    var _DataManager_setupNewGame =
        DataManager.setupNewGame;
    DataManager.setupNewGame = function() {
        _DataManager_setupNewGame.call(this);
        window.LE.save = window.LE.Core.createSaveData();
        $gameSwitches.setValue(storyIntroSwitchId, true);
        log('new game setup completed');
    };

    window.LE.Core.restoreStamina = function() {
        var save = window.LE.Core.ensureSaveData();
        if (save.stamina < save.maxStamina) {
            save.stamina = Math.min(
                save.maxStamina,
                save.stamina + this.parameters.staminaRegen
            );
        }
    };

    var _Game_Player_getInputDirection =
        Game_Player.prototype.getInputDirection;
    Game_Player.prototype.getInputDirection = function() {
        var direction = _Game_Player_getInputDirection.call(this);
        if (direction > 0) {
            return direction;
        }
        if (window.LE.Core.isActionKeyPressed('le_up')) {
            return 8;
        }
        if (window.LE.Core.isActionKeyPressed('le_left')) {
            return 4;
        }
        if (window.LE.Core.isActionKeyPressed('le_down')) {
            return 2;
        }
        if (window.LE.Core.isActionKeyPressed('le_right')) {
            return 6;
        }
        return 0;
    };

    var _Game_Player_update = Game_Player.prototype.update;
    Game_Player.prototype.update = function(sceneActive) {
        _Game_Player_update.call(this, sceneActive);
        if (sceneActive && !$gameMap.isEventRunning()) {
            window.LE.Core.restoreStamina();
            if (LE.Core.isActionKeyTriggered('le_interact')) {
                $gamePlayer.checkEventTriggerHere([0]);
                if (!$gameMap.setupStartingEvent()) {
                    $gamePlayer.checkEventTriggerThere([0,1,2]);
                    $gameMap.setupStartingEvent();
                }
            }
            var actor = $gameParty && $gameParty.leader();
            if (actor && actor.hp <= 0) {
                actor.setHp(Math.floor(actor.mhp * 0.5));
                window.LE.save.hp = actor.hp;
                $gameScreen.startFlash([255, 80, 80, 180], 30);
                LE.Audio.playSe('PlayerDied');
                var respawnMap = window.LE.save.chapter >= 2 ? 1 : 2;
                var respawnX = respawnMap === 1 ? 15 : 8;
                var respawnY = respawnMap === 1 ? 10 : 10;
                $gamePlayer._leSuppressPortalSpawnSound = true;
                $gamePlayer.reserveTransfer(
                    respawnMap, respawnX, respawnY, 0, 1
                );
            }
        }
    };

    window.LE.Core.isActionKeyPressed = function(name) {
        if (window.LE.Core._keyPressed[name] ||
                window.LE.Core._virtualKeyPressed[name]) {
            return true;
        }
        return typeof Input !== 'undefined' && Input.isPressed(name);
    };

    window.LE.Core.isActionKeyTriggered = function(name) {
        if (window.LE.Core._keyTriggered[name]) {
            window.LE.Core._keyTriggered[name] = false;
            return true;
        }
        if (window.LE.Core._virtualKeyTriggered[name]) {
            window.LE.Core._virtualKeyTriggered[name] = false;
            return true;
        }
        return typeof Input !== 'undefined' && Input.isTriggered(name);
    };

    window.LE.Core.setChapter = function(chapter) {
        window.LE.Core.ensureSaveData();
        window.LE.save.chapter = chapter;
        if ($gameVariables) {
            $gameVariables.setValue(1, chapter);
        }
    };

    window.LE.Core.setSwitch = function(id, value) {
        if ($gameSwitches) {
            $gameSwitches.setValue(id, !!value);
        }
    };

    window.LE.Core.getSwitch = function(id) {
        return !!($gameSwitches && $gameSwitches.value(id));
    };

    window.LE.Core.setVariable = function(id, value) {
        if ($gameVariables) {
            $gameVariables.setValue(id, value);
        }
    };

    window.LE.Core.getVariable = function(id) {
        return $gameVariables ? $gameVariables.value(id) : 0;
    };

    function nextMessageWordWidth(messageWindow, textState) {
        var text = textState.text;
        var index = textState.index + 1;
        var width = 0;
        var originalFontSize = messageWindow.contents.fontSize;
        try {
            while (index < text.length) {
                var character = text[index];
                if (character === ' ' || character === '\n' ||
                        character === '\f') {
                    break;
                }
                if (character === '\x1b') {
                    var escapeMatch =
                        /^[\$\.\|\^!><\{\}\\]|^[A-Z]+/i.exec(
                            text.slice(index + 1)
                        );
                    if (!escapeMatch) {
                        index++;
                        continue;
                    }
                    var escapeCode = escapeMatch[0].toUpperCase();
                    index += escapeMatch[0].length + 1;
                    if (escapeCode === '{') {
                        messageWindow.makeFontBigger();
                    } else if (escapeCode === '}') {
                        messageWindow.makeFontSmaller();
                    } else if (text[index] === '[') {
                        var parameterEnd = text.indexOf(']', index);
                        if (parameterEnd >= 0) {
                            if (escapeCode === 'I') {
                                width += (Window_Base._iconWidth || 32) + 4;
                            }
                            index = parameterEnd + 1;
                        }
                    }
                    continue;
                }
                width += messageWindow.textWidth(character);
                index++;
            }
        } finally {
            messageWindow.contents.fontSize = originalFontSize;
        }
        return width;
    }

    var _Window_Message_processNormalCharacter =
        Window_Message.prototype.processNormalCharacter;
    Window_Message.prototype.processNormalCharacter = function(textState) {
        var character = textState.text[textState.index];
        if (character === ' ' && textState.x > textState.left &&
                textState.x + this.textWidth(' ') +
                nextMessageWordWidth(this, textState) >
                this.contents.width) {
            this.processNewLine(textState);
            while (textState.text[textState.index] === ' ') {
                textState.index++;
            }
            return;
        }
        if (character !== ' ' && textState.x > textState.left &&
                textState.x + this.textWidth(character) >
                this.contents.width) {
            var characterIndex = textState.index;
            this.processNewLine(textState);
            textState.index = characterIndex;
            return;
        }
        _Window_Message_processNormalCharacter.call(this, textState);
    };

    log('foundation loaded');
})();
