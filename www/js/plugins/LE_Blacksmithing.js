/*:
 * @plugindesc The Last Ember - Inventory, equipment, and blacksmith crafting.
 * @author Copilot
 * @version 1.0.0
 * @help
 * Press I for usable items, equipment, materials, quests, and skill info.
 * Blacksmithing unlocks after Chapter 3.
 * Select a recipe to review its materials, then choose Forge or Close.
 * Requires LE_Core.
 */
(function() {
    window.LE = window.LE || {};
    window.LE.Crafting = {
        recipes: [
            {name: 'Iron Sword', weaponId: 5,
                needs: {'Iron Ore': 3}},
            {name: 'Steel Sword', weaponId: 6,
                needs: {'Iron Ore': 5, 'Rare Ore': 1, 'Timber': 1}},
            {name: 'Ember Blade', weaponId: 7,
                needs: {'Ember Fragment': 1, 'Rare Ore': 1,
                    'Forest Essence': 1}},
            {name: 'Legendary Sword', weaponId: 8,
                needs: {'Ember Fragment': 3, 'Dragon Scale': 1,
                    'Iron Ore': 3, 'Timber': 2}},
            {name: 'Iron Spear', weaponId: 11,
                needs: {'Iron Ore': 2, 'Copper Ore': 1, 'Timber': 2}},
            {name: 'Hunter Bow', weaponId: 12,
                needs: {'Copper Ore': 1, 'Timber': 3, 'Wolf Hide': 1}},
            {name: 'Iron Helm', armorId: 5,
                needs: {'Iron Ore': 2, 'Timber': 1}},
            {name: 'Leather Armor', armorId: 6,
                needs: {'Copper Ore': 2, 'Timber': 2, 'Wolf Hide': 1}},
            {name: 'Reinforced Shield', armorId: 7,
                needs: {'Iron Ore': 3, 'Timber': 2}}
        ],
        canCraft: function(recipe) {
            var save = LE.Core.ensureSaveData();
            for (var material in recipe.needs) {
                if (!Object.prototype.hasOwnProperty.call(recipe.needs,
                        material)) {
                    continue;
                }
                if ((save.inventory[material] || 0) <
                        recipe.needs[material]) {
                    return false;
                }
            }
            return true;
        },
        openForge: function() {
            var save = LE.Core.ensureSaveData();
            if (save.chapter < 3) {
                $gameMessage.add('The blacksmithing forge is still locked.');
                return false;
            }
            SceneManager.push(Scene_LEForge);
            return true;
        },
        craft: function(recipe) {
            if (!this.canCraft(recipe)) {
                return false;
            }
            var item = recipe.armorId ?
                $dataArmors[recipe.armorId] :
                $dataWeapons[recipe.weaponId];
            if (!item || item.name !== recipe.name) {
                throw new Error('Recipe item is missing: ' + recipe.name);
            }
            var save = LE.Core.ensureSaveData();
            for (var material in recipe.needs) {
                if (Object.prototype.hasOwnProperty.call(recipe.needs,
                        material)) {
                    save.inventory[material] -= recipe.needs[material];
                }
            }
            $gameParty.gainItem(item, 1);
            if (recipe.weaponId &&
                    save.weaponsOwned.indexOf(recipe.name) < 0) {
                save.weaponsOwned.push(recipe.name);
            }
            if (recipe.name === 'Legendary Sword' && LE.Quests) {
                LE.Quests.increment('main5', 'sword');
            }
            AudioManager.playSe({name: 'Hammer', pan: 0, pitch: 100,
                volume: 100});
            $gameScreen.startFlash([255, 160, 80, 180], 20);
            return true;
        }
    };

    function Window_LEInventoryCommand() {
        this.initialize.apply(this, arguments);
    }
    Window_LEInventoryCommand.prototype =
        Object.create(Window_Command.prototype);
    Window_LEInventoryCommand.prototype.constructor =
        Window_LEInventoryCommand;
    Window_LEInventoryCommand.prototype.makeCommandList = function() {
        this.addCommand('Use Items', 'inventory');
        this.addCommand('Equipment', 'equipment');
        this.addCommand('Materials', 'materials');
        this.addCommand('Blacksmith', 'craft');
        this.addCommand('Quest Journal', 'quests');
        this.addCommand('Skills', 'skills');
        this.addCommand('Cancel', 'cancel');
    };

    function Scene_LEInventory() {
        this.initialize.apply(this, arguments);
    }
    Scene_LEInventory.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEInventory.prototype.constructor = Scene_LEInventory;
    Scene_LEInventory.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._commandWindow = new Window_LEInventoryCommand(0, 0);
        this._commandWindow.setHandler('inventory', this.inventory.bind(this));
        this._commandWindow.setHandler('equipment', this.equipment.bind(this));
        this._commandWindow.setHandler('materials', this.materials.bind(this));
        this._commandWindow.setHandler('craft', this.craft.bind(this));
        this._commandWindow.setHandler('quests', this.quests.bind(this));
        this._commandWindow.setHandler('skills', this.skills.bind(this));
        this._commandWindow.setHandler('cancel', this.pop.bind(this));
        this._commandWindow.select(0);
        this.addWindow(this._commandWindow);
    };
    Scene_LEInventory.prototype.inventory = function() {
        SceneManager.push(Scene_Item);
    };
    Scene_LEInventory.prototype.equipment = function() {
        SceneManager.push(Scene_Equip);
    };
    Scene_LEInventory.prototype.materials = function() {
        SceneManager.push(Scene_LEMaterials);
    };
    Scene_LEInventory.prototype.craft = function() {
        if (!LE.Crafting.openForge()) {
            SceneManager.pop();
            return;
        }
    };
    Scene_LEInventory.prototype.quests = function() {
        SceneManager.push(Scene_LEJournal);
    };
    Scene_LEInventory.prototype.skills = function() {
        SceneManager.push(Scene_LESkills);
    };
    window.Scene_LEInventory = Scene_LEInventory;

    function Window_LESkillsCommand() {
        this.initialize.apply(this, arguments);
    }
    Window_LESkillsCommand.prototype =
        Object.create(Window_Command.prototype);
    Window_LESkillsCommand.prototype.constructor = Window_LESkillsCommand;
    Window_LESkillsCommand.prototype.windowWidth = function() {
        return Math.min(Graphics.boxWidth - 48, 680);
    };
    Window_LESkillsCommand.prototype.numVisibleRows = function() {
        return 5;
    };
    Window_LESkillsCommand.prototype.makeCommandList = function() {
        this.addCommand('Skill Points: ' +
            LE.Core.ensureSaveData().skillPoints +
            ' | Cooldowns in seconds', 'points', false);
        for (var i = 0; i < LE.Skills.definitions.length; i++) {
            var skill = LE.Skills.definitions[i];
            this.addCommand(
                LE.Skills.menuLabel(skill.id), 'skill' + skill.id
            );
        }
        this.addCommand('Return', 'cancel');
    };

    function Scene_LESkills() {
        this.initialize.apply(this, arguments);
    }
    Scene_LESkills.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LESkills.prototype.constructor = Scene_LESkills;
    Scene_LESkills.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._skillWindow = new Window_LESkillsCommand(0, 0);
        this._skillWindow.x =
            Math.floor((Graphics.boxWidth - this._skillWindow.width) / 2);
        this._skillWindow.y =
            Math.floor((Graphics.boxHeight - this._skillWindow.height) / 2);
        for (var i = 0; i < LE.Skills.definitions.length; i++) {
            (function(skill, scene) {
                scene._skillWindow.setHandler('skill' + skill.id,
                    function() {
                        if (LE.Skills.learnOrUpgrade(skill.id)) {
                            LE.Audio.playSe('UpgradeSucceed');
                        } else {
                            SoundManager.playBuzzer();
                        }
                        scene._skillWindow.refresh();
                        scene._skillWindow.activate();
                    });
            })(LE.Skills.definitions[i], this);
        }
        this._skillWindow.setHandler('cancel', this.pop.bind(this));
        this._skillWindow.select(1);
        this.addWindow(this._skillWindow);
    };
    Scene_LESkills.prototype.pop = function() {
        SceneManager.pop();
    };
    window.Scene_LESkills = Scene_LESkills;
    Scene_LEInventory.prototype.pop = function() {
        SceneManager.pop();
    };

    function Scene_LEMaterials() {
        this.initialize.apply(this, arguments);
    }
    Scene_LEMaterials.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEMaterials.prototype.constructor = Scene_LEMaterials;
    Scene_LEMaterials.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._window = new Window_Base(0, 0,
            Graphics.boxWidth, Graphics.boxHeight);
        this.addWindow(this._window);
        this.refresh();
    };
    Scene_LEMaterials.prototype.refresh = function() {
        var contents = this._window.contents;
        var theme = LE.UITheme;
        var colors = theme.colors;
        contents.clear();
        theme.drawPanel(contents, 16, 10, contents.width - 32, 48,
            'rgba(17, 22, 32, 0.78)',
            'rgba(232, 171, 87, 0.34)', 9);
        contents.fontSize = 21;
        contents.textColor = colors.text;
        contents.drawText('CRAFTING MATERIALS', 30, 18,
            contents.width - 60, 28, 'left');
        var save = LE.Core.ensureSaveData();
        var y = 74;
        var hasMaterials = false;
        for (var name in save.inventory) {
            if (Object.prototype.hasOwnProperty.call(save.inventory, name) &&
                    save.inventory[name] > 0) {
                theme.drawPanel(contents, 24, y, contents.width - 48, 34,
                    'rgba(255, 255, 255, 0.035)',
                    'rgba(232, 171, 87, 0.12)', 7);
                contents.fontSize = 17;
                contents.textColor = colors.text;
                contents.drawText(name, 40, y + 4,
                    contents.width - 130, 24, 'left');
                contents.textColor = colors.accent;
                contents.drawText('x' + save.inventory[name],
                    contents.width - 94, y + 4, 54, 24, 'right');
                y += 42;
                hasMaterials = true;
            }
        }
        if (!hasMaterials) {
            contents.fontSize = 16;
            contents.textColor = colors.muted;
            contents.drawText('No crafting materials collected yet.',
                40, y, contents.width - 80, 24, 'left');
        }
    };
    Scene_LEMaterials.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (Input.isTriggered('cancel')) {
            SceneManager.pop();
        }
    };
    window.Scene_LEMaterials = Scene_LEMaterials;

    function Window_LEForgeCommand() {
        this.initialize.apply(this, arguments);
    }
    Window_LEForgeCommand.prototype = Object.create(Window_Command.prototype);
    Window_LEForgeCommand.prototype.constructor = Window_LEForgeCommand;
    Window_LEForgeCommand.prototype.makeCommandList = function() {
        for (var i = 0; i < LE.Crafting.recipes.length; i++) {
            var recipe = LE.Crafting.recipes[i];
            var can = LE.Crafting.canCraft(recipe);
            this.addCommand((can ? '[READY] ' : '[NEEDS] ') +
                recipe.name, 'recipe' + i);
        }
        this.addCommand('Return', 'cancel');
    };

    function Window_LEForgePopup() {
        this.initialize.apply(this, arguments);
    }
    Window_LEForgePopup.prototype = Object.create(Window_Command.prototype);
    Window_LEForgePopup.prototype.constructor = Window_LEForgePopup;
    Window_LEForgePopup.prototype.initialize = function(recipe) {
        this._recipe = recipe;
        this._statusText = '';
        var width = this.windowWidth();
        var height = this.windowHeight();
        var x = Math.floor((Graphics.boxWidth - width) / 2);
        var y = Math.floor((Graphics.boxHeight - height) / 2);
        Window_Command.prototype.initialize.call(this, x, y);
    };
    Window_LEForgePopup.prototype.windowWidth = function() {
        return Math.min(Graphics.boxWidth - 48, 560);
    };
    Window_LEForgePopup.prototype.buttonStartRow = function() {
        return 3 + Object.keys(this._recipe.needs).length;
    };
    Window_LEForgePopup.prototype.windowHeight = function() {
        return this.fittingHeight(this.buttonStartRow() + 2);
    };
    Window_LEForgePopup.prototype.numVisibleRows = function() {
        return 2;
    };
    Window_LEForgePopup.prototype.makeCommandList = function() {
        this.addCommand('Forge', 'forge');
        this.addCommand('Close', 'close');
    };
    Window_LEForgePopup.prototype.setRecipe = function(recipe) {
        this._recipe = recipe;
        this._statusText = '';
        var width = this.windowWidth();
        var height = this.windowHeight();
        this.move(
            Math.floor((Graphics.boxWidth - width) / 2),
            Math.floor((Graphics.boxHeight - height) / 2),
            width,
            height
        );
        this.createContents();
        this.refresh();
    };
    Window_LEForgePopup.prototype.setStatus = function(text) {
        this._statusText = text;
    };
    Window_LEForgePopup.prototype.itemRect = function(index) {
        var rect = Window_Selectable.prototype.itemRect.call(this, index);
        rect.y = (this.buttonStartRow() + index) * this.lineHeight();
        return rect;
    };
    Window_LEForgePopup.prototype.drawAllItems = function() {
        this.drawRecipeDetails();
        Window_Selectable.prototype.drawAllItems.call(this);
    };
    Window_LEForgePopup.prototype.drawRecipeDetails = function() {
        var width = this.contentsWidth();
        var lineHeight = this.lineHeight();
        var needs = this._recipe.needs;
        var save = LE.Core.ensureSaveData();
        var y = 0;

        this.contents.fontSize = 22;
        this.changeTextColor(this.systemColor());
        this.drawText(this._recipe.name, 0, y, width, 'center');
        this.resetFontSettings();

        y += lineHeight;
        this.contents.fontSize = 16;
        this.changeTextColor(this.systemColor());
        this.drawText('MATERIALS (OWNED / REQUIRED)',
            0, y, width, 'left');

        y += lineHeight;
        this.contents.fontSize = 18;
        for (var material in needs) {
            if (!Object.prototype.hasOwnProperty.call(needs, material)) {
                continue;
            }
            var required = needs[material];
            var owned = save.inventory[material] || 0;
            this.changeTextColor(owned >= required ?
                this.normalColor() : this.crisisColor());
            this.drawText(material, 0, y, width - 96, 'left');
            this.drawText(owned + ' / ' + required,
                width - 96, y, 96, 'right');
            y += lineHeight;
        }

        this.resetFontSettings();
        this.changeTextColor(this.normalColor());
        this.drawText(this._statusText, 0, y, width, 'center');
    };

    function Scene_LEForge() {
        this.initialize.apply(this, arguments);
    }
    Scene_LEForge.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_LEForge.prototype.constructor = Scene_LEForge;
    Scene_LEForge.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this._window = new Window_LEForgeCommand(0, 0);
        for (var r = 0; r < LE.Crafting.recipes.length; r++) {
            (function(index, scene) {
                scene._window.setHandler('recipe' + index, function() {
                    scene.openRecipe(index);
                });
            })(r, this);
        }
        this._window.setHandler('cancel', function() {
            SceneManager.pop();
        });
        this._window.select(0);
        this.addWindow(this._window);

        this._forgePopup = new Window_LEForgePopup(
            LE.Crafting.recipes[0]
        );
        this._forgePopup.setHandler(
            'forge',
            this.forgeSelected.bind(this)
        );
        this._forgePopup.setHandler(
            'close',
            this.closeRecipe.bind(this)
        );
        this._forgePopup.setHandler(
            'cancel',
            this.closeRecipe.bind(this)
        );
        this._forgePopup.hide();
        this._forgePopup.deactivate();
        this.addWindow(this._forgePopup);

        this._statusWindow = new Window_Base(0,
            Graphics.boxHeight - 72, Graphics.boxWidth, 72);
        this.addWindow(this._statusWindow);
    };
    Scene_LEForge.prototype.openRecipe = function(index) {
        var recipe = LE.Crafting.recipes[index];
        if (!recipe) {
            throw new Error('Blacksmith recipe is missing: ' + index);
        }
        this._selectedRecipe = recipe;
        this._window.deactivate();
        this._statusWindow.hide();
        this._forgePopup.setRecipe(recipe);
        this._forgePopup.show();
        this._forgePopup.select(0);
        this._forgePopup.activate();
    };
    Scene_LEForge.prototype.forgeSelected = function() {
        var recipe = this._selectedRecipe;
        if (LE.Crafting.craft(recipe)) {
            this.showForgeStatus(recipe.name +
                ' forged successfully.');
        } else {
            SoundManager.playBuzzer();
            this.showForgeStatus('Missing materials for ' +
                recipe.name + '.');
        }
        this.refreshForge();
    };
    Scene_LEForge.prototype.closeRecipe = function() {
        this._forgePopup.deactivate();
        this._forgePopup.hide();
        this._selectedRecipe = null;
        this._window.refresh();
        this._window.activate();
        this._statusWindow.show();
    };
    Scene_LEForge.prototype.showForgeStatus = function(text) {
        this._statusWindow.contents.clear();
        this._statusWindow.drawText(text, 12, 0,
            Graphics.boxWidth - 24, 'left');
        this._forgePopup.setStatus(text);
    };
    Scene_LEForge.prototype.refreshForge = function() {
        this._window.refresh();
        this._forgePopup.refresh();
        this._window.deactivate();
        this._forgePopup.activate();
    };
    window.Scene_LEForge = Scene_LEForge;

    var _Scene_Map_updateCallMenu =
        Scene_Map.prototype.isMenuCalled;
    Scene_Map.prototype.isMenuCalled = function() {
        var inventoryTriggered =
            LE.Core.isActionKeyTriggered('le_inventory');
        if (inventoryTriggered ||
                LE.Core.isActionKeyPressed('le_inventory')) {
            this._leInventoryMenuRequested = true;
            return true;
        }
        return _Scene_Map_updateCallMenu.call(this);
    };

    var _Scene_Map_callMenu = Scene_Map.prototype.callMenu;
    Scene_Map.prototype.callMenu = function() {
        if (this._leInventoryMenuRequested) {
            this._leInventoryMenuRequested = false;
            SceneManager.push(Scene_LEInventory);
            this.menuCalling = true;
        } else {
            _Scene_Map_callMenu.call(this);
        }
    };
})();
