/*:
 * @plugindesc The Last Ember - Main quests, side quests, and journal.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Quest progress is recorded from story events and enemy defeats. Main quests
 * complete when all journal objectives are done; completing them unlocks the
 * next-stage exit. Return gates remain available for backtracking. Optional
 * chapter trials award a one-time XP and skill-point bonus; their enemies can
 * still be farmed for normal XP. Revisiting an earlier map never lowers the
 * chapter.
 * Open the quest journal from the I menu.
 * Requires LE_Core.
 */
(function() {
    window.LE = window.LE || {};
    var definitions = {
        main1: {
            name: 'The Fall of Ashenwood',
            description: 'Speak with Aldric, receive his keepsakes, and defeat the Corrupted Wolf.',
            objectives: {
                aldric: {name: 'Speak with Aldric', target: 1},
                sacrifice: {name: 'Receive Aldric\'s keepsakes', target: 1},
                wolf: {name: 'Defeat the Corrupted Wolf', target: 1}
            }
        },
        main2: {
            name: 'The Whispering Forest',
            description: 'Meet Lyra, rescue the villagers, and defeat the Forest Guardian.',
            objectives: {
                lyra: {name: 'Meet Lyra', target: 1},
                villagers: {name: 'Rescue missing villagers', target: 3},
                guardian: {name: 'Defeat the Forest Guardian', target: 1}
            }
        },
        main3: {
            name: 'The Forgotten Mine',
            description: 'Activate the mine switches and defeat the Iron Golem.',
            objectives: {
                switches: {name: 'Activate mine switches', target: 2},
                golem: {name: 'Defeat the Iron Golem', target: 1}
            }
        },
        main4: {
            name: 'The Fallen Kingdom',
            description: 'Read the royal records and defeat the Fallen Knight.',
            objectives: {
                library: {name: 'Read the royal records', target: 1},
                knight: {name: 'Defeat the Fallen Knight', target: 1}
            }
        },
        main5: {
            name: 'The Ancient Forge',
            description: 'Activate the mechanisms, defeat the Ember Dragon, and forge the Legendary Sword.',
            objectives: {
                mechanisms: {name: 'Activate ancient mechanisms', target: 3},
                dragon: {name: 'Defeat the Ember Dragon', target: 1},
                sword: {name: 'Forge the Legendary Sword', target: 1}
            }
        },
        main6: {
            name: 'The Last Ember',
            description: 'Defeat the Hollow King.',
            objectives: {
                king: {name: 'Defeat the Hollow King', target: 1}
            }
        },
        lyra: {
            name: 'Lyra\'s Lost Keepsake',
            description: 'Return Lyra\'s keepsake from the forest cabin.',
            objectives: {
                keepsake: {name: 'Recover Lyra\'s keepsake', target: 1}
            }
        },
        side1: {
            name: 'Ashenwood Patrol',
            description: 'Defeat four Cinder Slimes in the Ashenwood trial.',
            objectives: {
                enemies: {name: 'Defeat Cinder Slimes', target: 4}
            },
            reward: {exp: 100, skillPoints: 1}
        },
        side2: {
            name: 'Whispering Grove Hunt',
            description: 'Defeat four Moss Spirits in the forest trial.',
            objectives: {
                enemies: {name: 'Defeat Moss Spirits', target: 4}
            },
            reward: {exp: 150, skillPoints: 1}
        },
        side3: {
            name: 'Forgotten Mine Sweep',
            description: 'Defeat four Mine Bats in the mine trial.',
            objectives: {
                enemies: {name: 'Defeat Mine Bats', target: 4}
            },
            reward: {exp: 200, skillPoints: 1}
        },
        side4: {
            name: 'Fallen Kingdom Purge',
            description: 'Defeat four Hollow Imps in the kingdom trial.',
            objectives: {
                enemies: {name: 'Defeat Hollow Imps', target: 4}
            },
            reward: {exp: 250, skillPoints: 1}
        },
        side5: {
            name: 'Ancient Forge Trial',
            description: 'Defeat four Ember Wisps in the forge trial.',
            objectives: {
                enemies: {name: 'Defeat Ember Wisps', target: 4}
            },
            reward: {exp: 300, skillPoints: 1}
        },
        side6: {
            name: 'Dark Castle Assault',
            description: 'Defeat four monsters in the castle trial.',
            objectives: {
                enemies: {name: 'Defeat Castle Monsters', target: 4}
            },
            reward: {exp: 350, skillPoints: 1}
        },
        princess: {
            name: 'The Lost Princess',
            description: 'Defeat the maze bandits, rescue the princess, and return her to the king.',
            objectives: {
                bandits: {name: 'Defeat maze bandits', target: 3},
                rescue: {name: 'Find the princess in the maze', target: 1},
                return: {name: 'Return the princess to the king', target: 1}
            },
            reward: {exp: 300, skillPoints: 1}
        }
    };

    var savedBossObjectives = {
        main1: {key: '1:2', objective: 'wolf'},
        main2: {key: '3:7', objective: 'guardian'},
        main3: {key: '4:5', objective: 'golem'},
        main4: {key: '5:2', objective: 'knight'},
        main5: {key: '6:5', objective: 'dragon'},
        main6: {key: '7:4', objective: 'king'}
    };

    function allObjectivesComplete(id, quest) {
        var objectives = definitions[id].objectives;
        for (var objectiveId in objectives) {
            if (Object.prototype.hasOwnProperty.call(
                    objectives, objectiveId) &&
                    ((quest.objectives || {})[objectiveId] || 0) <
                    objectives[objectiveId].target) {
                return false;
            }
        }
        return true;
    }

    function refreshProgress(id, quest) {
        var objectives = definitions[id].objectives;
        var total = 0;
        var completed = 0;
        for (var objectiveId in objectives) {
            if (Object.prototype.hasOwnProperty.call(
                    objectives, objectiveId)) {
                var target = objectives[objectiveId].target;
                total += target;
                completed += Math.min(
                    quest.objectives[objectiveId] || 0, target
                );
            }
        }
        quest.progress = total > 0 ? completed / total : 1;
    }

    function stopLyraAfterRescue(quest) {
        var target = definitions.main2.objectives.villagers.target;
        if (quest.objectives.villagers >= target && LE.Companion &&
                typeof LE.Companion.stopFollowing === 'function') {
            LE.Companion.stopFollowing();
        }
    }

    window.LE.Quests = {
        definitions: definitions,
        start: function(id) {
            if (!definitions[id]) {
                throw new Error('Unknown quest: ' + id);
            }
            var save = LE.Core.ensureSaveData();
            var quest = save.quests[id];
            if (!quest) {
                quest = {status: 'active', progress: 0, objectives: {}};
                save.quests[id] = quest;
            }
            if (quest.status === 'complete' && !quest.objectives) {
                if (id === 'lyra' && save.lyraSideQuestComplete) {
                    quest.objectives = {keepsake: 1};
                } else {
                    quest.status = 'active';
                    quest.objectives = {};
                }
            }
            quest.objectives = quest.objectives || {};
            if (quest.status !== 'complete') {
                quest.status = 'active';
                for (var objectiveId in definitions[id].objectives) {
                    if (Object.prototype.hasOwnProperty.call(
                            definitions[id].objectives, objectiveId) &&
                            typeof quest.objectives[objectiveId] !== 'number') {
                        quest.objectives[objectiveId] = 0;
                    }
                }
                if (id === 'main1' && $gameMap && $gameMap.mapId() === 1 &&
                        window.$dataMap && window.$dataMap.events) {
                    var sacrificeEventId = 0;
                    for (var eventId = 1;
                            eventId < window.$dataMap.events.length;
                            eventId++) {
                        var eventData = window.$dataMap.events[eventId];
                        if (eventData &&
                                eventData.name === 'Aldric Sacrifice') {
                            sacrificeEventId = eventId;
                            break;
                        }
                    }
                    if (sacrificeEventId &&
                            ((save.questEvents['1:' + sacrificeEventId +
                            ':aldric-reward']) ||
                            ($gameSelfSwitches && $gameSelfSwitches.value([
                                1, sacrificeEventId, 'A'
                            ])))) {
                        quest.objectives.sacrifice = 1;
                    }
                }
                var savedBoss = savedBossObjectives[id];
                var bossState = savedBoss && save.bossStates &&
                    save.bossStates[savedBoss.key];
                if (bossState && bossState.dead) {
                    quest.objectives[savedBoss.objective] =
                        definitions[id].objectives[
                            savedBoss.objective
                        ].target;
                }
                refreshProgress(id, quest);
                if (id === 'main5' && $gameParty &&
                        $gameParty.hasItem($dataWeapons[8], true) &&
                        save.weaponsOwned.indexOf('Legendary Sword') >= 0) {
                    quest.objectives.sword = 1;
                    refreshProgress(id, quest);
                }
            }
            if (id === 'main2') {
                stopLyraAfterRescue(quest);
            }
            if (quest.status !== 'complete' &&
                    allObjectivesComplete(id, quest)) {
                this.complete(id);
            }
            return quest;
        },
        increment: function(id, objectiveId, amount) {
            var definition = definitions[id];
            if (!definition || !definition.objectives[objectiveId]) {
                throw new Error('Unknown quest objective: ' +
                    id + '/' + objectiveId);
            }
            var quest = LE.Core.ensureSaveData().quests[id];
            if (!quest || quest.status !== 'active') {
                return false;
            }
            quest.objectives = quest.objectives || {};
            var objective = definition.objectives[objectiveId];
            var increment = Math.max(1, Number(amount) || 1);
            quest.objectives[objectiveId] = Math.min(
                objective.target,
                (quest.objectives[objectiveId] || 0) + increment
            );
            refreshProgress(id, quest);
            if (id === 'main2' && objectiveId === 'villagers') {
                stopLyraAfterRescue(quest);
            }
            if (allObjectivesComplete(id, quest)) {
                this.complete(id);
            }
            return true;
        },
        recordEvent: function(event, questId, objectiveId) {
            var save = LE.Core.ensureSaveData();
            var key = $gameMap.mapId() + ':' + event.eventId() + ':' +
                questId + ':' + objectiveId;
            if (save.questEvents[key]) {
                return false;
            }
            var recorded = this.increment(questId, objectiveId, 1);
            if (recorded) {
                save.questEvents[key] = true;
            }
            return recorded;
        },
        complete: function(id) {
            var save = LE.Core.ensureSaveData();
            var quest = save.quests[id];
            if (!definitions[id] || !quest ||
                    !allObjectivesComplete(id, quest)) {
                return false;
            }
            if (quest.status === 'complete') {
                return true;
            }
            quest.status = 'complete';
            quest.progress = 1;
            if (id === 'lyra') {
                save.lyraSideQuestComplete = true;
            }
            if (id.indexOf('main') === 0) {
                var nextDoor = id === 'main6' ?
                    'The door to the ending is now open.' :
                    'The door to the next chapter is now open.';
                $gameMessage.add('Main mission complete: ' +
                    definitions[id].name + '. ' + nextDoor);
            }
            var reward = definitions[id].reward;
            if (reward) {
                if (!LE.Progression ||
                        typeof LE.Progression.gainExp !== 'function') {
                    throw new Error('LE.Progression is required for mission rewards.');
                }
                LE.Progression.gainExp(reward.exp);
                save.skillPoints += reward.skillPoints;
                $gameMessage.add('Side mission complete: ' +
                    definitions[id].name + '. Reward: ' + reward.exp +
                    ' EXP and ' + reward.skillPoints + ' Skill Point.');
            }
            return true;
        },
        isComplete: function(id) {
            var quest = LE.Core.ensureSaveData().quests[id];
            return !!quest && quest.status === 'complete';
        }
    };

    var mapQuests = {
        1: 'main1',
        3: 'main2',
        4: 'main3',
        5: 'main4',
        6: 'main5',
        7: 'main6',
        9: 'side1',
        10: 'side2',
        11: 'side3',
        12: 'side4',
        13: 'side5',
        14: 'side6',
        15: 'princess'
    };

    var mapChapters = {
        1: 1,
        2: 1,
        3: 2,
        4: 3,
        5: 4,
        6: 5,
        7: 6,
        8: 6,
        9: 1,
        10: 2,
        11: 3,
        12: 4,
        13: 5,
        14: 6,
        15: 4
    };

    function syncChapter(mapId) {
        var chapter = mapChapters[mapId];
        if (!chapter) {
            return;
        }
        var save = LE.Core.ensureSaveData();
        if ((Number(save.chapter) || 1) < chapter) {
            LE.Core.setChapter(chapter);
        }
    }

    var _Game_Map_setup = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function(mapId) {
        _Game_Map_setup.call(this, mapId);
        syncChapter(mapId);
        if (mapQuests[mapId]) {
            LE.Quests.start(mapQuests[mapId]);
        }
    };

    var _DataManager_extractSaveContents =
        DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _DataManager_extractSaveContents.call(this, contents);
        if ($gameMap) {
            syncChapter($gameMap.mapId());
        }
    };

    var eventObjectives = {
        '1:Aldric': [['main1', 'aldric']],
        '1:Aldric Sacrifice': [['main1', 'sacrifice']],
        '3:Lyra': [['main2', 'lyra']],
        '3:Missing Villager 1': [['main2', 'villagers']],
        '3:Missing Villager 2': [['main2', 'villagers']],
        '3:Missing Villager 3': [['main2', 'villagers']],
        '3:Abandoned Cabin': [['lyra', 'keepsake']],
        '4:Mine Switch 1': [['main3', 'switches']],
        '4:Mine Switch 2': [['main3', 'switches']],
        '5:Royal Library': [['main4', 'library']],
        '6:Forge Mechanism 1': [['main5', 'mechanisms']],
        '6:Forge Mechanism 2': [['main5', 'mechanisms']],
        '6:Forge Mechanism 3': [['main5', 'mechanisms']],
        '15:Princess': [['princess', 'rescue']],
        '5:King': [['princess', 'return']]
    };

    var oneTimeEvents = {
        '3:Missing Villager 1': 'This villager has already been rescued.',
        '3:Missing Villager 2': 'This villager has already been rescued.',
        '3:Missing Villager 3': 'This villager has already been rescued.',
        '3:Abandoned Cabin': 'Lyra has already recovered her keepsake.',
        '1:Aldric Sacrifice': 'Aldric has already entrusted you with his keepsakes.',
        '4:Mine Switch 1': 'This switch has already been activated.',
        '4:Mine Switch 2': 'This switch has already been activated.',
        '5:Royal Library': 'You have already read the royal records.',
        '6:Forge Mechanism 1': 'This mechanism has already been activated.',
        '6:Forge Mechanism 2': 'This mechanism has already been activated.',
        '6:Forge Mechanism 3': 'This mechanism has already been activated.',
        '7:Final Ember Fragment': 'You have already recovered this fragment.',
        '15:Princess': 'You have already found the princess. Return her to the king.',
        '5:King': 'The princess has already been returned safely.'
    };

    var exitGates = {
        '1:Ashenwood Exit': 'main1',
        '3:Mine Exit': 'main2',
        '4:Kingdom Exit': 'main3',
        '5:Ancient Archive Exit': 'main4',
        '6:Castle Exit': 'main5',
        '7:Endings Exit': 'main6'
    };

    var eventPrerequisites = {
        '3:Abandoned Cabin': {
            quest: 'lyra',
            message: 'Meet Lyra before searching the abandoned cabin.'
        },
        '15:Princess': {
            quest: 'princess',
            objective: 'bandits',
            target: 3,
            message: 'Defeat the three bandits in the maze before you approach the princess.'
        }
    };

    function missingObjectiveNames(id) {
        var definition = definitions[id];
        var quest = LE.Core.ensureSaveData().quests[id];
        var missing = [];
        for (var objectiveId in definition.objectives) {
            if (Object.prototype.hasOwnProperty.call(
                    definition.objectives, objectiveId) &&
                    (!quest || !quest.objectives ||
                    (quest.objectives[objectiveId] || 0) <
                    definition.objectives[objectiveId].target)) {
                var target = definition.objectives[objectiveId].target;
                var current = quest && quest.objectives ?
                    quest.objectives[objectiveId] || 0 : 0;
                missing.push(definition.objectives[objectiveId].name +
                    ' (' + current + '/' + target + ')');
            }
        }
        if (missing.length === 0) {
            missing.push('Review the Quest Journal');
        }
        return missing;
    }

    var _Game_Player_reserveTransfer =
        Game_Player.prototype.reserveTransfer;
    Game_Player.prototype.reserveTransfer = function(
            mapId, x, y, direction, fadeType) {
        var sourceChapter = mapChapters[$gameMap.mapId()];
        var targetChapter = mapChapters[mapId];
        var requiredQuest = null;
        if (mapId === 8) {
            requiredQuest = 'main6';
        } else if (sourceChapter && targetChapter > sourceChapter) {
            requiredQuest = 'main' + sourceChapter;
        }
        if (requiredQuest && !LE.Quests.isComplete(requiredQuest)) {
            $gameMessage.add('Finish the main mission "' +
                definitions[requiredQuest].name +
                '" before leaving this chapter. Complete these objectives: ' +
                missingObjectiveNames(requiredQuest).join(', ') + '.');
            return;
        }
        _Game_Player_reserveTransfer.call(
            this, mapId, x, y, direction, fadeType
        );
    };

    var _Game_Event_start = Game_Event.prototype.start;
    Game_Event.prototype.start = function() {
        var eventData = this.event();
        if (!eventData) {
            return;
        }
        var mapId = $gameMap.mapId();
        var eventKey = mapId + ':' + this._eventId + ':mission-event';
        var nameKey = mapId + ':' + eventData.name;
        var save = LE.Core.ensureSaveData();
        var prerequisite = eventPrerequisites[nameKey];
        if (prerequisite &&
                (!save.quests[prerequisite.quest] ||
                save.quests[prerequisite.quest].status === 'inactive' ||
                (prerequisite.objective &&
                ((save.quests[prerequisite.quest].objectives || {})[
                    prerequisite.objective
                ] || 0) < prerequisite.target))) {
            $gameMessage.add(prerequisite.message);
            return;
        }
        var gateQuest = exitGates[nameKey];
        if (gateQuest && !LE.Quests.isComplete(gateQuest)) {
            $gameMessage.add('The way is blocked. Complete these objectives: ' +
                missingObjectiveNames(gateQuest).join(', ') +
                '. Check I > Quest Journal, then return to this exit.');
            return;
        }
        var repeatMessage = oneTimeEvents[nameKey];
        var cabinReturnDoor = mapId === 3 &&
            eventData.name === 'Abandoned Cabin' &&
            $gameSelfSwitches.value([mapId, this._eventId, 'A']);
        if (repeatMessage && save.questEvents[eventKey] &&
                !cabinReturnDoor) {
            $gameMessage.add(repeatMessage);
            return;
        }
        var princessQuest = save.quests.princess;
        if (mapId === 5 && eventData.name === 'King' &&
                princessQuest && princessQuest.objectives &&
                princessQuest.objectives.rescue >= 1) {
            $gameSelfSwitches.setValue([5, this._eventId, 'A'], true);
            this.refresh();
        }
        _Game_Event_start.call(this);
        if (mapId === 3 && eventData.name === 'Lyra') {
            LE.Quests.start('lyra');
        }
        if (mapId === 5 && (eventData.name === 'Princess Maze Entrance' ||
                eventData.name === 'King')) {
            LE.Quests.start('princess');
        }
        var objectives = eventObjectives[nameKey];
        var hasObjectiveMapping = !!objectives;
        if (mapId === 5 && eventData.name === 'King' &&
                (!save.quests.princess ||
                (save.quests.princess.objectives || {}).rescue < 1)) {
            objectives = null;
        }
        var recordedObjective = false;
        if (objectives) {
            for (var i = 0; i < objectives.length; i++) {
                var questId = objectives[i][0];
                var objectiveId = objectives[i][1];
                var quest = save.quests[questId];
                var definition = definitions[questId].objectives[
                    objectiveId
                ];
                var objectiveKey = mapId + ':' + this._eventId + ':' +
                    questId + ':' + objectiveId;
                if (save.questEvents[objectiveKey] ||
                        (quest && quest.objectives &&
                        quest.objectives[objectiveId] >=
                        definition.target) ||
                        LE.Quests.recordEvent(
                            this, questId, objectiveId
                        )) {
                    recordedObjective = true;
                }
            }
        }
        if (mapId === 5 && eventData.name === 'King' &&
                LE.Quests.isComplete('princess')) {
            $gameSelfSwitches.setValue([5, 13, 'A'], true);
            var returnedPrincess = $gameMap.event(13);
            if (returnedPrincess) {
                returnedPrincess.refresh();
            }
        }
        if (repeatMessage && (recordedObjective ||
                (!objectives && !hasObjectiveMapping))) {
            save.questEvents[eventKey] = true;
        }
    };

    var enemyObjectives = {
        '1:Corrupted Wolf': ['main1', 'wolf'],
        '3:Forest Guardian': ['main2', 'guardian'],
        '4:Iron Golem': ['main3', 'golem'],
        '5:Fallen Knight': ['main4', 'knight'],
        '6:Ember Dragon': ['main5', 'dragon'],
        '7:The Hollow King': ['main6', 'king'],
        '9:Cinder Slime': ['side1', 'enemies'],
        '10:Moss Spirit': ['side2', 'enemies'],
        '11:Mine Bat': ['side3', 'enemies'],
        '12:Hollow Imp': ['side4', 'enemies'],
        '13:Ember Wisp': ['side5', 'enemies'],
        '14:Royal Guard': ['side6', 'enemies'],
        '14:Hollow Slime': ['side6', 'enemies'],
        '15:Bandit': ['princess', 'bandits']
    };
    var fragmentRewards = {
        '3:Forest Guardian': 'forest',
        '4:Iron Golem': 'mine',
        '5:Fallen Knight': 'kingdom'
    };

    var _damageEnemy = LE.PlayerCombat.damageEnemy;
    LE.PlayerCombat.damageEnemy = function(gameEvent, damage, animationId) {
        var enemy = gameEvent && !gameEvent._erased ?
            this.getEnemyData(gameEvent) : null;
        var wasDead = !enemy || enemy.dead;
        var result = _damageEnemy.call(
            this, gameEvent, damage, animationId
        );
        if (result && enemy && !wasDead && enemy.dead) {
            var enemyKey = $gameMap.mapId() + ':' + enemy.name;
            var objective = enemyObjectives[enemyKey];
            if (objective) {
                LE.Quests.increment(objective[0], objective[1]);
            }
            var fragmentKey = fragmentRewards[enemyKey];
            if (fragmentKey && LE.Core.addEmberFragment(fragmentKey)) {
                if (LE.Loot) {
                    var previousDrop = LE.Loot.lastDrop;
                    LE.Loot.lastDrop = previousDrop ?
                        previousDrop + ', Ember Fragment' :
                        'Ember Fragment';
                }
            }
        }
        return result;
    };

    function Scene_LEJournal() {
        this.initialize.apply(this, arguments);
    }
    Scene_LEJournal.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEJournal.prototype.constructor = Scene_LEJournal;
    Scene_LEJournal.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._window = new Window_Base(0, 0,
            Graphics.boxWidth, Graphics.boxHeight);
        this.addWindow(this._window);
        this.refresh();
    };
    Scene_LEJournal.prototype.refresh = function() {
        var save = LE.Core.ensureSaveData();
        var window = this._window;
        var contents = window.contents;
        var theme = LE.UITheme;
        var colors = theme.colors;
        var groups = [
            {title: 'STORY MISSIONS',
                ids: ['main1', 'main2', 'main3', 'main4', 'main5', 'main6']},
            {title: 'SIDE MISSIONS',
                ids: ['lyra', 'side1', 'side2', 'side3', 'side4',
                    'side5', 'side6', 'princess']}
        ];
        contents.clear();
        contents.fontFace = 'GameFont';
        contents.fontSize = 23;
        contents.textColor = colors.text;
        contents.drawText('QUEST JOURNAL', 22, 8,
            contents.width - 44, 30, 'left');
        contents.fontSize = 13;
        contents.textColor = colors.accent;
        contents.drawText('CHAPTER ' + save.chapter, 22, 35,
            contents.width - 44, 20, 'left');

        var cardY = 62;
        var cardHeight = contents.height - cardY - 12;
        var gap = 16;
        var columnWidth = Math.floor((contents.width - 24 - gap) / 2);
        for (var groupIndex = 0; groupIndex < groups.length;
                groupIndex++) {
            var group = groups[groupIndex];
            var x = 12 + groupIndex * (columnWidth + gap);
            theme.drawPanel(contents, x, cardY, columnWidth, cardHeight,
                'rgba(17, 22, 32, 0.72)',
                'rgba(232, 171, 87, 0.32)', 10);
            contents.fontSize = 16;
            contents.textColor = colors.accent;
            contents.drawText(group.title, x + 14, cardY + 9,
                columnWidth - 28, 22, 'left');
            contents.fillRect(x + 14, cardY + 36,
                columnWidth - 28, 1, 'rgba(232, 171, 87, 0.38)');

            var y = cardY + 46;
            for (var i = 0; i < group.ids.length; i++) {
                var id = group.ids[i];
                var quest = save.quests[id];
                var status = quest ? quest.status : 'inactive';
                var definition = LE.Quests.definitions[id];
                var statusText = status === 'complete' ? 'COMPLETE' :
                    status === 'active' ? 'ACTIVE' : 'INACTIVE';
                var statusColor = status === 'complete' ? colors.success :
                    status === 'active' ? colors.accent : colors.muted;
                contents.fontSize = 14;
                contents.textColor = colors.text;
                contents.drawText(definition.name, x + 14, y,
                    columnWidth - 112, 20, 'left');
                contents.fontSize = 11;
                contents.textColor = statusColor;
                contents.drawText(statusText, x + columnWidth - 92, y,
                    78, 20, 'right');
                y += 20;
                contents.fontSize = 12;
                for (var objectiveId in definition.objectives) {
                    if (Object.prototype.hasOwnProperty.call(
                            definition.objectives, objectiveId)) {
                        var objective = definition.objectives[objectiveId];
                        var current = quest && quest.objectives ?
                            quest.objectives[objectiveId] || 0 : 0;
                        contents.textColor = current >= objective.target ?
                            colors.success : colors.muted;
                        contents.drawText('- ' + objective.name,
                            x + 20, y, columnWidth - 82, 18, 'left');
                        contents.drawText(current + '/' + objective.target,
                            x + columnWidth - 56, y, 42, 18, 'right');
                        y += 17;
                    }
                }
                y += 5;
            }
        }
    };
    Scene_LEJournal.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (Input.isTriggered('cancel')) {
            SceneManager.pop();
        }
    };
    window.Scene_LEJournal = Scene_LEJournal;
})();
