/*:
 * @plugindesc The Last Ember - Shared ember-and-charcoal UI theme.
 * @author Copilot
 * @help Applies a consistent theme to RPG Maker windows and custom UI panels.
 */
(function() {
    var colors = {
        accent: '#e8ab57',
        text: '#f5f0e8',
        muted: '#c4c0bb',
        disabled: '#777983',
        panel: '#10151f',
        border: '#715b3d',
        success: '#8bd0a0',
        danger: '#e1766b',
        hp: '#df6c61',
        stamina: '#74c9b9',
        blue: '#84acd9',
        gaugeBack: '#252a33'
    };

    function roundedRect(context, x, y, width, height, radius) {
        radius = Math.max(0, Math.min(radius, width / 2, height / 2));
        context.beginPath();
        context.moveTo(x + radius, y);
        context.lineTo(x + width - radius, y);
        context.arcTo(x + width, y, x + width, y + radius, radius);
        context.lineTo(x + width, y + height - radius);
        context.arcTo(
            x + width, y + height, x + width - radius, y + height, radius
        );
        context.lineTo(x + radius, y + height);
        context.arcTo(x, y + height, x, y + height - radius, radius);
        context.lineTo(x, y + radius);
        context.arcTo(x, y, x + radius, y, radius);
        context.closePath();
    }

    function drawPanel(bitmap, x, y, width, height, fill, stroke, radius) {
        if (width <= 0 || height <= 0) {
            return;
        }
        var context = bitmap._context;
        context.save();
        roundedRect(context, x, y, width, height, radius || 10);
        context.fillStyle = fill || 'rgba(16, 21, 31, 0.9)';
        context.fill();
        if (stroke) {
            context.strokeStyle = stroke;
            context.lineWidth = 1;
            context.stroke();
        }
        context.restore();
        bitmap._setDirty();
    }

    window.LE = window.LE || {};
    window.LE.UITheme = {
        colors: colors,
        roundedRect: roundedRect,
        drawPanel: drawPanel
    };

    Window_Base.prototype.standardFontSize = function() {
        return 24;
    };

    Window_Base.prototype.standardBackOpacity = function() {
        return 224;
    };

    Window_Base.prototype.updateTone = function() {
        this.setTone(-24, -18, -10);
    };

    Window_Base.prototype.normalColor = function() {
        return colors.text;
    };

    Window_Base.prototype.systemColor = function() {
        return colors.accent;
    };

    Window_Base.prototype.crisisColor = function() {
        return colors.accent;
    };

    Window_Base.prototype.deathColor = function() {
        return colors.danger;
    };

    Window_Base.prototype.gaugeBackColor = function() {
        return colors.gaugeBack;
    };

    Window_Base.prototype.hpGaugeColor1 = function() {
        return '#c95250';
    };

    Window_Base.prototype.hpGaugeColor2 = function() {
        return colors.hp;
    };

    Window_Base.prototype.mpGaugeColor1 = function() {
        return '#4c86c6';
    };

    Window_Base.prototype.mpGaugeColor2 = function() {
        return colors.blue;
    };

    Window_Base.prototype.tpGaugeColor1 = function() {
        return '#bb7c3d';
    };

    Window_Base.prototype.tpGaugeColor2 = function() {
        return colors.accent;
    };

    Window_Base.prototype.powerUpColor = function() {
        return colors.success;
    };

    Window_Base.prototype.powerDownColor = function() {
        return colors.danger;
    };

    Window.prototype._refreshBack = function() {
        var margin = this._margin;
        var width = this._width - margin * 2;
        var height = this._height - margin * 2;
        var bitmap = new Bitmap(width, height);
        this._windowBackSprite.bitmap = bitmap;
        this._windowBackSprite.setFrame(0, 0, width, height);
        this._windowBackSprite.move(margin, margin);
        if (width > 0 && height > 0) {
            drawPanel(bitmap, 0, 0, width, height,
                'rgba(13, 18, 27, 0.94)', null, 10);
        }
    };

    Window.prototype._refreshFrame = function() {
        var width = this._width;
        var height = this._height;
        var bitmap = new Bitmap(width, height);
        this._windowFrameSprite.bitmap = bitmap;
        this._windowFrameSprite.setFrame(0, 0, width, height);
        if (width > 2 && height > 2) {
            drawPanel(bitmap, 1, 1, width - 2, height - 2,
                'rgba(0, 0, 0, 0)', 'rgba(232, 171, 87, 0.46)', 10);
        }
    };

    Window.prototype._refreshCursor = function() {
        var padding = this._padding;
        var x = this._cursorRect.x + padding - this.origin.x;
        var y = this._cursorRect.y + padding - this.origin.y;
        var width = this._cursorRect.width;
        var height = this._cursorRect.height;
        var x2 = Math.max(x, padding);
        var y2 = Math.max(y, padding);
        var width2 = Math.min(width, this._width - padding - x2);
        var height2 = Math.min(height, this._height - padding - y2);
        var bitmap = new Bitmap(width2, height2);
        this._windowCursorSprite.bitmap = bitmap;
        this._windowCursorSprite.setFrame(0, 0, width2, height2);
        this._windowCursorSprite.move(x2, y2);
        if (width2 > 0 && height2 > 0 && width > 0 && height > 0) {
            var context = bitmap._context;
            context.save();
            context.beginPath();
            context.rect(0, 0, width2, height2);
            context.clip();
            roundedRect(
                context, x - x2 + 1, y - y2 + 1,
                width - 2, height - 2, 8
            );
            context.fillStyle = 'rgba(232, 171, 87, 0.13)';
            context.fill();
            context.strokeStyle = 'rgba(232, 171, 87, 0.58)';
            context.lineWidth = 1;
            context.stroke();
            context.restore();
            bitmap._setDirty();
        }
    };
})();
