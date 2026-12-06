/*:
 * @plugindesc The Last Ember - Real-time combat HUD.
 * @author Copilot
 * @version 1.0.0
 *
 * @help
 * Adds player HP/stamina, nearest enemy HP, boss HP, and loot display.
 * Uses RPG Maker MV window and bitmap rendering resources.
 * Requires LE_Core.
 */

(function() {
    function Sprite_LECombatUI() {
        this.initialize.apply(this, arguments);
    }

    Sprite_LECombatUI.prototype = Object.create(Sprite.prototype);
    Sprite_LECombatUI.prototype.constructor = Sprite_LECombatUI;

    Sprite_LECombatUI.prototype.initialize = function() {
        Sprite.prototype.initialize.call(this);
        this.bitmap = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        this.bitmap.smooth = false;
        this._lootFrames = 0;
    };

    Sprite_LECombatUI.prototype.update = function() {
        Sprite.prototype.update.call(this);
        if ($gameMap && $gameMap.mapId() === 8) {
            this.visible = false;
            this.bitmap.clear();
            return;
        }
        this.visible = true;
        this.bitmap.clear();
        this.bitmap.fontFace = 'GameFont';
        this.drawPlayerBars();
        this.drawEnemyBars();
        this.drawControlGuide();
        if (LE.Loot && LE.Loot.lastDrop) {
            if (this._lootFrames === 0) {
                this._lootFrames = 180;
            }
            this._lootFrames--;
            if (this._lootFrames > 0) {
                var lootWidth = Math.min(300, Graphics.boxWidth - 32);
                var lootX = (Graphics.boxWidth - lootWidth) / 2;
                var lootY = Graphics.boxHeight -
                    (LE.MobileControls && LE.MobileControls.isAndroid ?
                        124 : 112);
                this.drawPanel(lootX, lootY, lootWidth, 34);
                this.bitmap.fontSize = 14;
                this.bitmap.textColor = LE.UITheme.colors.text;
                this.bitmap.drawText('Loot: ' + LE.Loot.lastDrop,
                    lootX + 14, lootY + 5, lootWidth - 28, 24, 'left');
            } else {
                LE.Loot.lastDrop = null;
            }
        }
    };

    Sprite_LECombatUI.prototype.drawPanel = function(x, y, width, height) {
        LE.UITheme.drawPanel(
            this.bitmap, x, y, width, height,
            'rgba(13, 18, 27, 0.88)', 'rgba(232, 171, 87, 0.38)', 9
        );
    };

    Sprite_LECombatUI.prototype.drawBar =
        function(x, y, width, height, ratio, color1, color2) {
            var context = this.bitmap._context;
            var theme = LE.UITheme;
            theme.roundedRect(context, x, y, width, height, height / 2);
            context.fillStyle = theme.colors.gaugeBack;
            context.fill();
            var fillWidth = width * Math.max(0, Math.min(1, ratio));
            if (fillWidth > 0) {
                theme.roundedRect(
                    context, x, y, fillWidth, height, height / 2
                );
                var gradient = context.createLinearGradient(x, y, x, y + height);
                gradient.addColorStop(0, color1);
                gradient.addColorStop(1, color2);
                context.fillStyle = gradient;
                context.fill();
            }
            this.bitmap._setDirty();
        };

    Sprite_LECombatUI.prototype.drawControlGuide = function() {
        if (LE.MobileControls && LE.MobileControls.isAndroid) {
            return;
        }
        var width = Math.min(560, Graphics.boxWidth - 32);
        var x = (Graphics.boxWidth - width) / 2;
        var y = Graphics.boxHeight - 42;
        this.drawPanel(x, y, width, 32);
        this.bitmap.fontSize = 12;
        this.bitmap.textColor = LE.UITheme.colors.muted;
        this.bitmap.drawText(
            'WASD Move  J Attack  K Heavy  Space Dodge  1-3 Skills  E Talk  I Menu',
            x + 12,
            y + 6,
            width - 24,
            20,
            'center'
        );
    };

    Sprite_LECombatUI.prototype.drawPlayerBars = function() {
        var actor = $gameParty && $gameParty.leader();
        if (!actor) {
            return;
        }
        var save = LE.Core.ensureSaveData();
        var hp = actor.hp;
        var maxHp = actor.mhp;
        var stamina = save.stamina;
        var maxStamina = save.maxStamina;
        var theme = LE.UITheme.colors;
        this.drawPanel(12, 12, 208, 82);
        this.bitmap.fontSize = 12;
        this.bitmap.textColor = theme.accent;
        this.bitmap.drawText('VITALS', 24, 18, 70, 18, 'left');
        this.bitmap.textColor = theme.text;
        this.bitmap.fontSize = 14;
        this.bitmap.drawText('HP  ' + hp + ' / ' + maxHp,
            24, 35, 182, 20, 'left');
        this.drawBar(24, 57, 182, 8, hp / maxHp, '#c95250', theme.hp);
        this.bitmap.fontSize = 11;
        this.bitmap.textColor = theme.muted;
        this.bitmap.drawText('STAMINA', 24, 69, 84, 16, 'left');
        this.bitmap.textColor = theme.stamina;
        this.bitmap.drawText(stamina + ' / ' + maxStamina,
            108, 69, 98, 16, 'right');
    };

    Sprite_LECombatUI.prototype.drawEnemyBars = function() {
        if (!$gameMap) {
            return;
        }
        var nearest = null;
        var nearestDistance = 999;
        var boss = null;
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) {
            var eventData = events[i].event();
            if (!eventData || !eventData.note ||
                    eventData.note.indexOf('<LEEnemy:') < 0) {
                continue;
            }
            var enemy = LE.PlayerCombat.getEnemyData(events[i]);
            if (enemy.dead) {
                continue;
            }
            var distance = LE.Hitbox.tileDistance(
                $gamePlayer.x, $gamePlayer.y,
                events[i].x, events[i].y
            );
            if (enemy.boss) {
                boss = enemy;
            } else if (distance < nearestDistance && distance <= 4) {
                nearestDistance = distance;
                nearest = enemy;
            }
        }

        if (nearest) {
            var mobile = LE.MobileControls && LE.MobileControls.isAndroid;
            var enemyWidth = Math.min(238, Graphics.boxWidth - 32);
            var enemyX = mobile ? (Graphics.boxWidth - enemyWidth) / 2 : 12;
            var enemyY = Graphics.boxHeight - (mobile ? 82 : 80);
            this.drawEnemyBar(nearest, enemyX, enemyY, enemyWidth, false);
        }
        if (boss) {
            this.drawEnemyBar(boss, (Graphics.boxWidth - 350) / 2,
                12, 350, true);
        }
    };

    Sprite_LECombatUI.prototype.drawEnemyBar =
        function(enemy, x, y, width, isBoss) {
            var height = isBoss ? 48 : 38;
            var ratio = Math.max(0, enemy.hp / enemy.maxHp);
            var theme = LE.UITheme.colors;
            this.drawPanel(x, y, width, height);
            this.bitmap.fontSize = isBoss ? 14 : 12;
            this.bitmap.textColor = isBoss ? theme.accent : theme.text;
            this.bitmap.drawText(enemy.name + '  ' + enemy.hp + '/' +
                enemy.maxHp, x + 12, y + 4, width - 24, 18, 'center');
            this.drawBar(x + 12, y + height - 16, width - 24, 7,
                ratio, isBoss ? '#b7653e' : '#bf644b', theme.hp);
        };

    window.Sprite_LECombatUI = Sprite_LECombatUI;

    var _Scene_Map_createDisplayObjects =
        Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _Scene_Map_createDisplayObjects.call(this);
        this._leCombatUI = new Sprite_LECombatUI();
        this._spriteset.addChild(this._leCombatUI);
    };
})();
