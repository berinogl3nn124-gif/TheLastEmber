/*:
 * @plugindesc The Last Ember - Multiple endings and final-boss resolution.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Resolves Ending A, B, or C when the player uses the unlocked ending exit.
 * The epilogue can be scrolled with W/S, the arrow keys, or the mouse wheel.
 * Press Enter to advance through the story and again at the end to close it.
 * Plays the ending sound effect when the epilogue opens.
 * The World Map unlocks after the epilogue. Interact with its shrine or press M
 * to travel between discovered locations.
 * Requires LE_Core and LE_QuestSystem.
 */
(function() {
    window.LE = window.LE || {};
    var worldMapDestinations = [
        {mapId: 1, x: 8, y: 10, returnMap: 1,
            name: 'Ashenwood Village', region: 'Chapter 1',
            description: 'The village where the journey began, now bright with life beside the river.'},
        {mapId: 2, x: 8, y: 10, returnMap: 1,
            name: "Aldric's Workshop", region: 'Chapter 1',
            description: "A quiet workshop, its forge still carrying Aldric's memory."},
        {mapId: 3, x: 3, y: 21, returnMap: 1,
            name: 'Whispering Forest', region: 'Chapter 2',
            description: 'A deep green woodland of old paths, hidden homes, and quiet clearings.'},
        {mapId: 4, x: 3, y: 20, returnMap: 1,
            name: 'Forgotten Mine', region: 'Chapter 3',
            description: 'The underground mine and its ancient mechanisms.'},
        {mapId: 5, x: 3, y: 20, returnMap: 1,
            name: 'Fallen Kingdom', region: 'Chapter 4',
            description: 'The ruined streets and royal archive of the old kingdom.'},
        {mapId: 6, x: 3, y: 20, returnMap: 1,
            name: 'Ancient Forge', region: 'Chapter 5',
            description: 'The legendary forge where the Ember Dragon once guarded the flame.'},
        {mapId: 7, x: 3, y: 20, returnMap: 1,
            name: 'Dark Castle', region: 'Chapter 6',
            description: 'The final stronghold, now open to revisit after the story.'},
        {mapId: 8, x: 11, y: 12, returnMap: 1,
            name: 'Eldoria - New Dawn', region: 'Endgame Sanctuary',
            description: 'A peaceful riverside home for the closing chapter of your journey.'},
        {mapId: 9, x: 8, y: 10, returnMap: 1,
            name: 'Ashenwood Patrol', region: 'Chapter 1 Trial',
            description: 'Return to the village training grounds and its optional challenge.'},
        {mapId: 10, x: 3, y: 21, returnMap: 1,
            name: 'Whispering Grove Hunt', region: 'Chapter 2 Trial',
            description: 'The forest trial grounds, still open for another hunt.'},
        {mapId: 11, x: 3, y: 20, returnMap: 1,
            name: 'Forgotten Mine Sweep', region: 'Chapter 3 Trial',
            description: "A return to the mine's optional monster challenge."},
        {mapId: 12, x: 3, y: 20, returnMap: 1,
            name: 'Fallen Kingdom Purge', region: 'Chapter 4 Trial',
            description: "The old kingdom's optional combat trial."},
        {mapId: 13, x: 3, y: 20, returnMap: 1,
            name: 'Ancient Forge Trial', region: 'Chapter 5 Trial',
            description: 'The forge trial grounds and their remaining Ember Wisps.'},
        {mapId: 14, x: 3, y: 20, returnMap: 1,
            name: 'Dark Castle Assault', region: 'Chapter 6 Trial',
            description: 'A final optional challenge in the castle.'},
        {mapId: 15, x: 1, y: 21, returnMap: 1,
            name: 'Lost Princess Maze', region: 'Side Story',
            description: 'The maze where the princess was held captive.'},
        {mapId: 16, x: 8, y: 11, returnMap: 1,
            name: 'Village Home', region: 'Ashenwood',
            description: 'A family home in the heart of the village.'},
        {mapId: 17, x: 8, y: 11, returnMap: 1,
            name: 'Riverside Home', region: 'Ashenwood',
            description: 'A small home overlooking the river.'},
        {mapId: 18, x: 8, y: 11, returnMap: 3,
            name: 'Abandoned Cabin', region: 'Whispering Forest',
            description: "The quiet cabin where Lyra's keepsake was found."}
    ];

    window.LE.Endings = {
        _epilogueActive: false,
        worldMapDestinations: worldMapDestinations,
        isWorldMapUnlocked: function() {
            var save = LE.Core.ensureSaveData();
            if (!save.worldMapUnlocked && $gameSelfSwitches &&
                    $gameSelfSwitches.value([8, 4, 'A'])) {
                save.worldMapUnlocked = true;
            }
            if (save.worldMapUnlocked && $gameSelfSwitches &&
                    !$gameSelfSwitches.value([8, 5, 'A'])) {
                $gameSelfSwitches.setValue([8, 5, 'A'], true);
            }
            return !!save.worldMapUnlocked;
        },
        openWorldMap: function() {
            if (!this.isWorldMapUnlocked()) {
                $gameMessage.add('The World Map has not awakened yet.');
                return false;
            }
            SceneManager.push(Scene_LEWorldMap);
            return true;
        },
        getEnding: function() {
            var save = LE.Core.ensureSaveData();
            if (save.endingChoice === 'accept') {
                return 'C';
            }
            if (LE.Core.hasAllEmberFragments() &&
                    save.lyraSideQuestComplete) {
                return 'A';
            }
            return 'B';
        },
        goToEndingMap: function() {
            var ending = this.getEnding();
            var save = LE.Core.ensureSaveData();
            save.endingChoice = ending;
            $gameVariables.setValue(8,
                ending === 'A' ? 1 : ending === 'B' ? 2 : 3);
            $gamePlayer.reserveTransfer(8, 11, 12, 0, 1);
        },
        buildEpilogue: function() {
            var save = LE.Core.ensureSaveData();
            var actor = $gameParty && $gameParty.leader();
            var hero = actor ? actor.name() : 'Kael';
            var chapters = [
                ['main1', 'It began in Ashenwood. Aldric gave ' + hero +
                    ' the broken sword and a reason to stand against the dark.'],
                ['main2', 'In the Whispering Forest, ' + hero +
                    ' joined Lyra, brought the missing villagers home, and faced the Forest Guardian.'],
                ['main3', 'Deep beneath the earth, ' + hero +
                    ' awakened the mine and brought down the Iron Golem.'],
                ['main4', 'In the ruined kingdom, royal records revealed the cost of the Hollow King’s rule. The Fallen Knight was laid to rest.'],
                ['main5', 'At the Ancient Forge, ' + hero +
                    ' rekindled its mechanisms, defeated the Ember Dragon, and forged the Legendary Sword.'],
                ['main6', 'At last, ' + hero +
                    ' stood before the Hollow King: the apprentice facing the master who stole the First Ember.']
            ];
            var story = [
                'Long after the last battle, Eldoria would tell the story of ' +
                    hero + '—and of every choice that carried the journey forward.'
            ];
            var i;
            for (i = 0; i < chapters.length; i++) {
                if (save.quests[chapters[i][0]] &&
                        save.quests[chapters[i][0]].status === 'complete') {
                    story.push(chapters[i][1]);
                }
            }

            var trialNames = [];
            for (i = 1; i <= 6; i++) {
                var trial = save.quests['side' + i];
                var definition = LE.Quests.definitions['side' + i];
                if (trial && trial.status === 'complete' && definition) {
                    trialNames.push(definition.name);
                }
            }
            if (trialNames.length) {
                story.push('The smaller victories mattered too. ' + hero +
                    ' answered the call of ' + trialNames.join(', ') + '.');
            }
            if (save.quests.lyra &&
                    save.quests.lyra.status === 'complete') {
                story.push('Lyra’s lost keepsake found its way home, and the trust between them endured beyond the forest.');
            }
            if (save.quests.princess &&
                    save.quests.princess.status === 'complete') {
                story.push('The Lost Princess returned safely to her people, another life the darkness failed to claim.');
            }

            var fragmentKeys = [
                'ashwood', 'forest', 'mine', 'kingdom', 'castle'
            ];
            var fragments = 0;
            for (i = 0; i < fragmentKeys.length; i++) {
                if (save.emberFragmentKeys[fragmentKeys[i]]) {
                    fragments++;
                }
            }
            story.push('Along the road, ' + hero + ' gathered ' + fragments +
                ' of the five Ember Fragments.');

            var ending = save.endingChoice;
            if (ending !== 'A' && ending !== 'B' && ending !== 'C') {
                ending = this.getEnding();
            }
            if (ending === 'A') {
                story.push('When the Hollow King offered a world without pain, ' +
                    hero + ' refused to trade freedom for silence. The five fragments united, the First Ember blazed again, and hope returned to Eldoria.');
            } else if (ending === 'C') {
                story.push('When the Hollow King offered a world without pain, ' +
                    hero + ' accepted. The Hollow Flame spread across Eldoria. Suffering ended, but so did the freedom to choose; the kingdom remembered both its peace and its price.');
            } else {
                var unfinished = [];
                if (!LE.Core.hasAllEmberFragments()) {
                    unfinished.push('some Ember Fragments remained lost');
                }
                if (!save.lyraSideQuestComplete) {
                    unfinished.push('Lyra’s keepsake was never recovered');
                }
                story.push('The Hollow King fell, but ' + unfinished.join(
                    ' and '
                ) + '. The First Ember could not be made whole. ' + hero +
                    ' stayed to rebuild the craft that might one day heal Eldoria.');
            }
            story.push('The journey ended. The story of ' + hero +
                ' became the light that led Eldoria into a new dawn.');
            story.push('THE END');
            return story;
        },
        playEpilogue: function() {
            if (this._epilogueActive) {
                return;
            }
            this._epilogueActive = true;
            SceneManager.push(Scene_LEEpilogue);
            if ($gameMap && $gameMap._interpreter) {
                $gameMap._interpreter.setWaitMode('leEpilogue');
            }
        }
    };

    var _GameInterpreter_updateWaitMode =
        Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === 'leEpilogue') {
            var waiting = LE.Endings._epilogueActive;
            if (!waiting) {
                this._waitMode = '';
            }
            return waiting;
        }
        return _GameInterpreter_updateWaitMode.call(this);
    };

    function Scene_LEEpilogue() {
        this.initialize.apply(this, arguments);
    }

    Scene_LEEpilogue.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEEpilogue.prototype.constructor = Scene_LEEpilogue;
    Scene_LEEpilogue.prototype.createBackground = function() {
        var bitmap = new Bitmap(Graphics.width, Graphics.height);
        bitmap.fillAll('#030508');
        this._backgroundSprite = new Sprite(bitmap);
        this.addChild(this._backgroundSprite);
    };
    Scene_LEEpilogue.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        LE.Audio.playStaticSe('EndingSoundEffects', 100);
        this._storyWindow = new Window_LEEpilogueStory(
            0, 0, Graphics.boxWidth, Graphics.boxHeight,
            LE.Endings.buildEpilogue()
        );
        this.addWindow(this._storyWindow);
    };
    Scene_LEEpilogue.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (this._storyWindow && Input.isTriggered('ok')) {
            if (this._storyWindow.isAtEnd()) {
                this._epilogueFinished = true;
                SceneManager.pop();
            } else {
                this._storyWindow.advance();
            }
        }
    };
    Scene_LEEpilogue.prototype.terminate = function() {
        Scene_MenuBase.prototype.terminate.call(this);
        if (this._epilogueFinished) {
            var save = LE.Core.ensureSaveData();
            save.worldMapUnlocked = true;
            if ($gameSelfSwitches) {
                $gameSelfSwitches.setValue([8, 5, 'A'], true);
            }
        }
        LE.Endings._epilogueActive = false;
    };

    function Window_LEEpilogueStory(x, y, width, height, paragraphs) {
        this._paragraphs = paragraphs;
        this._scrollY = 0;
        this._storyLines = [];
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.opacity = 0;
        this.backOpacity = 0;
        this._prepareStory();
        this.refresh();
    }

    Window_LEEpilogueStory.prototype =
        Object.create(Window_Base.prototype);
    Window_LEEpilogueStory.prototype.constructor = Window_LEEpilogueStory;
    Window_LEEpilogueStory.prototype.standardPadding = function() {
        return 18;
    };
    Window_LEEpilogueStory.prototype._prepareStory = function() {
        var bitmap = this.contents;
        var maxWidth = bitmap.width - 92;
        this._lineHeight = 28;
        var contentY = 0;
        bitmap.fontFace = 'GameFont';
        bitmap.fontSize = 18;
        for (var i = 0; i < this._paragraphs.length; i++) {
            var words = this._paragraphs[i].split(/\s+/);
            var line = '';
            for (var wordIndex = 0; wordIndex < words.length; wordIndex++) {
                var candidate = line ? line + ' ' + words[wordIndex] :
                    words[wordIndex];
                if (line && bitmap.measureTextWidth(candidate) > maxWidth) {
                    this._storyLines.push({
                        text: line,
                        y: contentY,
                        final: this._paragraphs[i] === 'THE END'
                    });
                    contentY += this._lineHeight;
                    line = words[wordIndex];
                } else {
                    line = candidate;
                }
            }
            if (line) {
                this._storyLines.push({
                    text: line,
                    y: contentY,
                    final: this._paragraphs[i] === 'THE END'
                });
                contentY += this._lineHeight;
            }
            if (i < this._paragraphs.length - 1) {
                this._storyLines.push({gap: true, y: contentY});
                contentY += 12;
            }
        }
        this._contentHeight = contentY;
        this._maxScroll = Math.max(0,
            this._contentHeight - this._viewportHeight());
    };
    Window_LEEpilogueStory.prototype._panel = function() {
        return {
            x: 4,
            y: 54,
            width: this.contents.width - 8,
            height: this.contents.height - 108
        };
    };
    Window_LEEpilogueStory.prototype._viewport = function() {
        var panel = this._panel();
        var top = panel.y + 48;
        var bottom = panel.y + panel.height - 58;
        return {
            x: panel.x + 22,
            y: top,
            width: panel.width - 58,
            height: Math.max(1, bottom - top)
        };
    };
    Window_LEEpilogueStory.prototype._viewportHeight = function() {
        return this._viewport().height;
    };
    Window_LEEpilogueStory.prototype.isAtEnd = function() {
        return this._scrollY >= this._maxScroll;
    };
    Window_LEEpilogueStory.prototype.advance = function() {
        this._scrollY = Math.min(this._maxScroll,
            this._scrollY + this._viewportHeight() * 0.8);
        this.refresh();
    };
    Window_LEEpilogueStory.prototype.refresh = function() {
        var contents = this.contents;
        var theme = LE.UITheme;
        var colors = theme.colors;
        var panel = this._panel();
        var viewport = this._viewport();
        contents.clear();
        contents.fontFace = 'GameFont';
        theme.drawPanel(contents, panel.x, panel.y, panel.width,
            panel.height, 'rgba(17, 22, 32, 0.88)',
            'rgba(232, 171, 87, 0.40)', 10);

        var context = contents._context;
        context.save();
        context.beginPath();
        context.rect(viewport.x, viewport.y,
            viewport.width, viewport.height);
        context.clip();
        for (var i = 0; i < this._storyLines.length; i++) {
            var storyLine = this._storyLines[i];
            var displayY = viewport.y + storyLine.y - this._scrollY;
            if (!storyLine.gap && displayY + this._lineHeight > viewport.y &&
                    displayY < viewport.y + viewport.height) {
                contents.fontSize = storyLine.final ? 22 : 18;
                contents.textColor = storyLine.final ?
                    colors.accent : colors.text;
                contents.drawText(storyLine.text, viewport.x, displayY,
                    viewport.width, this._lineHeight,
                    storyLine.final ? 'center' : 'left');
            }
        }
        context.restore();
        contents._setDirty();

        contents.fontSize = 22;
        contents.textColor = colors.text;
        contents.drawText('THE LAST EMBER', 8, 2,
            contents.width - 16, 28, 'left');
        contents.fontSize = 13;
        contents.textColor = colors.accent;
        contents.drawText('A JOURNEY REMEMBERED', 8, 30,
            contents.width - 16, 18, 'left');
        contents.fillRect(8, 50, contents.width - 16, 1,
            'rgba(232, 171, 87, 0.45)');

        if (this._maxScroll > 0) {
            var trackX = panel.x + panel.width - 20;
            contents.fillRect(trackX, viewport.y, 3, viewport.height,
                'rgba(196, 192, 187, 0.20)');
            var thumbHeight = Math.max(24,
                viewport.height * viewport.height /
                    Math.max(viewport.height, this._contentHeight));
            var thumbTravel = viewport.height - thumbHeight;
            var thumbY = viewport.y +
                thumbTravel * this._scrollY / this._maxScroll;
            contents.fillRect(trackX - 2, thumbY, 7, thumbHeight,
                colors.accent);
        }

        var percent = this._maxScroll ?
            Math.floor(this._scrollY * 100 / this._maxScroll) : 100;
        contents.fontSize = 12;
        contents.textColor = colors.muted;
        contents.drawText('READ ' + percent + '%', panel.x + 18,
            panel.y + panel.height - 32, 110, 20, 'left');
        contents.drawText(this.isAtEnd() ?
            'ENTER TO FINISH' :
            'SCROLL TO READ  •  W/S OR ↑/↓  •  MOUSE WHEEL',
            panel.x + 132, panel.y + panel.height - 32,
            panel.width - 150, 20, 'right');
    };
    Window_LEEpilogueStory.prototype.update = function() {
        Window_Base.prototype.update.call(this);
        var previousScroll = this._scrollY;
        if (Input.isRepeated('down') ||
                LE.Core.isActionKeyPressed('le_down')) {
            this._scrollY += 8;
        } else if (Input.isRepeated('up') ||
                LE.Core.isActionKeyPressed('le_up')) {
            this._scrollY -= 8;
        }
        if (TouchInput.wheelY) {
            this._scrollY += TouchInput.wheelY;
        }
        this._scrollY = Math.max(0,
            Math.min(this._maxScroll, this._scrollY));
        if (this._scrollY !== previousScroll) {
            this.refresh();
        }
    };

    function Window_LEWorldMapList() {
        this.initialize.apply(this, arguments);
    }

    Window_LEWorldMapList.prototype =
        Object.create(Window_Command.prototype);
    Window_LEWorldMapList.prototype.constructor = Window_LEWorldMapList;
    Window_LEWorldMapList.prototype.windowWidth = function() {
        return 360;
    };
    Window_LEWorldMapList.prototype.windowHeight = function() {
        return Graphics.boxHeight - 130;
    };
    Window_LEWorldMapList.prototype.standardPadding = function() {
        return 12;
    };
    Window_LEWorldMapList.prototype.makeCommandList = function() {
        for (var i = 0; i < worldMapDestinations.length; i++) {
            var destination = worldMapDestinations[i];
            var number = destination.mapId < 10 ?
                '0' + destination.mapId : String(destination.mapId);
            this.addCommand(number + '  ' + destination.name,
                'travel', true, i);
        }
    };

    function Scene_LEWorldMap() {
        this.initialize.apply(this, arguments);
    }

    Scene_LEWorldMap.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEWorldMap.prototype.constructor = Scene_LEWorldMap;
    Scene_LEWorldMap.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this.createHeader();
        this.createDetails();
        this._listWindow = new Window_LEWorldMapList(24, 94);
        this._listWindow.setHandler('travel', this.travel.bind(this));
        this._listWindow.setHandler('cancel', this.pop.bind(this));
        this.addWindow(this._listWindow);
        this._lastDestinationIndex = -1;
        this.refreshDetails();
    };
    Scene_LEWorldMap.prototype.createHeader = function() {
        this._headerWindow = new Window_Base(
            24, 18, Graphics.boxWidth - 48, 62
        );
        this._headerWindow.opacity = 0;
        this._headerWindow.backOpacity = 0;
        this.addWindow(this._headerWindow);
        var contents = this._headerWindow.contents;
        var colors = LE.UITheme.colors;
        LE.UITheme.drawPanel(contents, 0, 0, contents.width,
            contents.height, 'rgba(17, 22, 32, 0.92)',
            'rgba(232, 171, 87, 0.48)', 9);
        contents.fontSize = 23;
        contents.textColor = colors.accent;
        contents.drawText('WORLD MAP', 16, 2, 220, 30, 'left');
        contents.fontSize = 14;
        contents.textColor = colors.muted;
        contents.drawText('ELDORIA IS OPEN TO YOU',
            240, 7, contents.width - 256, 24, 'right');
    };
    Scene_LEWorldMap.prototype.createDetails = function() {
        var x = 404;
        var y = 94;
        this._detailsWindow = new Window_Base(
            x, y, Graphics.boxWidth - x - 24,
            Graphics.boxHeight - 130
        );
        this._detailsWindow.opacity = 0;
        this._detailsWindow.backOpacity = 0;
        this.addWindow(this._detailsWindow);
    };
    Scene_LEWorldMap.prototype.refreshDetails = function() {
        var index = this._listWindow.currentExt();
        if (index < 0 || !worldMapDestinations[index]) {
            return;
        }
        this._lastDestinationIndex = index;
        var destination = worldMapDestinations[index];
        var contents = this._detailsWindow.contents;
        var colors = LE.UITheme.colors;
        contents.clear();
        LE.UITheme.drawPanel(contents, 0, 0, contents.width,
            contents.height, 'rgba(17, 22, 32, 0.92)',
            'rgba(232, 171, 87, 0.32)', 9);
        contents.fontSize = 13;
        contents.textColor = colors.accent;
        contents.drawText('DESTINATION ' + (index + 1) + ' / ' +
            worldMapDestinations.length, 20, 20,
            contents.width - 40, 22, 'left');
        contents.fontSize = 22;
        contents.textColor = colors.text;
        contents.drawText(destination.name, 20, 54,
            contents.width - 40, 32, 'left');
        contents.fontSize = 15;
        contents.textColor = colors.accent;
        contents.drawText(destination.region, 20, 94,
            contents.width - 40, 24, 'left');
        contents.fillRect(20, 128, contents.width - 40, 1,
            'rgba(232, 171, 87, 0.30)');

        contents.fontSize = 16;
        contents.textColor = colors.text;
        var words = destination.description.split(/\s+/);
        var line = '';
        var y = 148;
        var lineHeight = 24;
        var maxWidth = contents.width - 40;
        for (var i = 0; i < words.length; i++) {
            var candidate = line ? line + ' ' + words[i] : words[i];
            if (line && contents.measureTextWidth(candidate) > maxWidth) {
                contents.drawText(line, 20, y, maxWidth, lineHeight, 'left');
                y += lineHeight;
                line = words[i];
            } else {
                line = candidate;
            }
        }
        if (line) {
            contents.drawText(line, 20, y, maxWidth, lineHeight, 'left');
        }

        var footerY = contents.height - 74;
        contents.fillRect(20, footerY, contents.width - 40, 1,
            'rgba(232, 171, 87, 0.30)');
        contents.fontSize = 14;
        contents.textColor = colors.accent;
        contents.drawText('ENTER  Travel to this location',
            20, footerY + 12, maxWidth, 22, 'left');
        contents.textColor = colors.muted;
        contents.drawText('ESC  Close     M  Open anywhere',
            20, footerY + 38, maxWidth, 22, 'left');
    };
    Scene_LEWorldMap.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (this._listWindow &&
                this._listWindow.currentExt() !==
                this._lastDestinationIndex) {
            this.refreshDetails();
        }
    };
    Scene_LEWorldMap.prototype.travel = function() {
        var destination =
            worldMapDestinations[this._listWindow.currentExt()];
        if (!destination || !$dataMapInfos[destination.mapId]) {
            throw new Error('World Map destination is missing.');
        }
        $gameVariables.setValue(50, destination.returnMap);
        $gamePlayer.reserveTransfer(
            destination.mapId, destination.x, destination.y, 2, 1
        );
        SceneManager.pop();
    };
    Scene_LEWorldMap.prototype.pop = function() {
        SceneManager.pop();
    };

    window.Scene_LEWorldMap = Scene_LEWorldMap;
    Input.keyMapper[77] = 'le_world_map';

    var _Scene_Map_isMenuCalled = Scene_Map.prototype.isMenuCalled;
    Scene_Map.prototype.isMenuCalled = function() {
        if (Input.isTriggered('le_world_map') &&
                LE.Endings.isWorldMapUnlocked() &&
                !$gameMap.isEventRunning() &&
                !$gameMessage.isBusy()) {
            this._leWorldMapRequested = true;
            return true;
        }
        return _Scene_Map_isMenuCalled.call(this);
    };

    var _Scene_Map_callMenu = Scene_Map.prototype.callMenu;
    Scene_Map.prototype.callMenu = function() {
        if (this._leWorldMapRequested) {
            this._leWorldMapRequested = false;
            SceneManager.push(Scene_LEWorldMap);
            this.menuCalling = true;
        } else {
            _Scene_Map_callMenu.call(this);
        }
    };

    window.Scene_LEEpilogue = Scene_LEEpilogue;
})();
