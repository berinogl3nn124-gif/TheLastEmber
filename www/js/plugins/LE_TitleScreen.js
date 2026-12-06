/*:
 * @plugindesc The Last Ember - Modern title screen styling.
 * @author Copilot
 * @help Restyles the title screen while preserving the standard commands.
 */
(function() {
    var colors = window.LE.UITheme.colors;

    var _Scene_Title_createBackground = Scene_Title.prototype.createBackground;
    Scene_Title.prototype.createBackground = function() {
        _Scene_Title_createBackground.call(this);
        var bitmap = new Bitmap(Graphics.width, Graphics.height);
        var context = bitmap._context;
        var sideShade = context.createLinearGradient(
            0, 0, Graphics.width * 0.78, 0
        );
        sideShade.addColorStop(0, 'rgba(7, 10, 17, 0.82)');
        sideShade.addColorStop(0.58, 'rgba(7, 10, 17, 0.46)');
        sideShade.addColorStop(1, 'rgba(7, 10, 17, 0.04)');
        context.fillStyle = sideShade;
        context.fillRect(0, 0, Graphics.width, Graphics.height);
        var lowerShade = context.createLinearGradient(
            0, Graphics.height * 0.48, 0, Graphics.height
        );
        lowerShade.addColorStop(0, 'rgba(7, 10, 17, 0)');
        lowerShade.addColorStop(1, 'rgba(7, 10, 17, 0.34)');
        context.fillStyle = lowerShade;
        context.fillRect(0, 0, Graphics.width, Graphics.height);
        bitmap._setDirty();
        this._leTitleShade = new Sprite(bitmap);
        this.addChild(this._leTitleShade);
    };

    Scene_Title.prototype.drawGameTitle = function() {
        var bitmap = this._gameTitleSprite.bitmap;
        bitmap.clear();
        bitmap.outlineWidth = 0;
        bitmap.fontFace = 'GameFont';
        bitmap.textColor = colors.muted;
        bitmap.fontSize = 14;
        bitmap.drawText(
            'A TALE OF ASHES AND STEEL',
            58, 126, Graphics.width - 116, 24, 'left'
        );
        bitmap.textColor = colors.text;
        bitmap.fontSize = 48;
        bitmap.drawText(
            'THE LAST', 54, 152, Graphics.width - 108, 62, 'left'
        );
        bitmap.textColor = colors.accent;
        bitmap.fontSize = 82;
        bitmap.drawText(
            'EMBER', 50, 201, Graphics.width - 100, 100, 'left'
        );
        bitmap.fillRect(62, 303, 74, 3, colors.accent);
        bitmap.textColor = colors.text;
        bitmap.fontSize = 18;
        bitmap.drawText(
            'Forge the weapons. Reclaim the flame.',
            62, 315, Graphics.width - 124, 28, 'left'
        );
    };

    var _Scene_Title_createForeground = Scene_Title.prototype.createForeground;
    Scene_Title.prototype.createForeground = function() {
        _Scene_Title_createForeground.call(this);
        var bitmap = new Bitmap(Graphics.width, Graphics.height);
        var context = bitmap._context;
        var panelX = Math.round(Graphics.width * 0.052);
        var panelY = Math.round(Graphics.height * 0.56);
        var panelWidth = Math.min(370, Graphics.width - panelX * 2);
        var panelHeight = 226;
        context.save();
        context.shadowColor = 'rgba(0, 0, 0, 0.38)';
        context.shadowBlur = 22;
        window.LE.UITheme.roundedRect(
            context, panelX, panelY, panelWidth, panelHeight, 14
        );
        context.fillStyle = 'rgba(12, 15, 23, 0.88)';
        context.fill();
        context.shadowBlur = 0;
        context.lineWidth = 1;
        context.strokeStyle = 'rgba(232, 171, 87, 0.55)';
        context.stroke();
        context.restore();
        bitmap.fillRect(panelX + 15, panelY + 16, 3, panelHeight - 32,
            colors.accent);
        bitmap.fontFace = 'GameFont';
        bitmap.fontSize = 13;
        bitmap.textColor = colors.accent;
        bitmap.drawText(
            'YOUR JOURNEY BEGINS',
            panelX + 30, panelY + 8, panelWidth - 48, 24, 'left'
        );
        bitmap.textColor = colors.muted;
        bitmap.fontSize = 12;
        bitmap.drawText(
            'ARROWS TO MOVE  /  ENTER OR TAP TO SELECT',
            panelX + 30, panelY + panelHeight - 29,
            panelWidth - 48, 20, 'left'
        );
        bitmap._setDirty();
        this._leTitlePanel = new Sprite(bitmap);
        this.addChild(this._leTitlePanel);
    };

    Window_TitleCommand.prototype.windowWidth = function() {
        return Math.min(336, Graphics.boxWidth - 48);
    };

    Window_TitleCommand.prototype.windowHeight = function() {
        return this.fittingHeight(this.numVisibleRows());
    };

    Window_TitleCommand.prototype.lineHeight = function() {
        return 46;
    };

    Window_TitleCommand.prototype.updatePlacement = function() {
        var panelX = Math.round(Graphics.boxWidth * 0.052);
        var panelY = Math.round(Graphics.boxHeight * 0.56);
        this.x = panelX + 15;
        this.y = panelY + 33;
        this.setBackgroundType(2);
    };

    Window_TitleCommand.prototype.updateCursor = function() {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_TitleCommand.prototype.drawItem = function(index) {
        var rect = this.itemRect(index);
        var active = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var context = this.contents._context;
        if (active) {
            context.save();
            window.LE.UITheme.roundedRect(
                context, rect.x + 2, rect.y + 3,
                rect.width - 4, rect.height - 6, 8
            );
            context.fillStyle = 'rgba(232, 171, 87, 0.13)';
            context.fill();
            context.strokeStyle = 'rgba(232, 171, 87, 0.5)';
            context.lineWidth = 1;
            context.stroke();
            context.restore();
            this.contents.drawCircle(
                rect.x + 18, rect.y + rect.height / 2, 3, colors.accent
            );
        }
        this.contents.fontFace = 'GameFont';
        this.contents.fontSize = 21;
        this.contents.textColor = enabled ? colors.text : colors.disabled;
        this.contents.drawText(
            this.commandName(index),
            rect.x + 32, rect.y + 4, rect.width - 48, rect.height - 8, 'left'
        );
        this.contents._setDirty();
    };

    var _Window_TitleCommand_update = Window_TitleCommand.prototype.update;
    Window_TitleCommand.prototype.update = function() {
        _Window_TitleCommand_update.call(this);
        if (this._leLastIndex !== this.index()) {
            this._leLastIndex = this.index();
            this.refresh();
        }
    };
})();
