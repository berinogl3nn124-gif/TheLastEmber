/*:
 * @plugindesc The Last Ember - Adds a visible delete button to name input.
 * @author Copilot
 * @help Adds a touch-friendly button that removes the last character.
 */
(function() {
    var _Window_NameEdit_refresh = Window_NameEdit.prototype.refresh;

    Window_NameEdit.prototype.deleteButtonRect = function() {
        return {
            x: this.contentsWidth() - 92,
            y: 8,
            width: 84,
            height: this.lineHeight()
        };
    };

    Window_NameEdit.prototype.drawDeleteButton = function() {
        var rect = this.deleteButtonRect();
        this.contents.fillRect(
            rect.x, rect.y, rect.width, rect.height, '#e1766b'
        );
        this.contents.fillRect(
            rect.x + 1, rect.y + 1, rect.width - 2, rect.height - 2,
            'rgba(74, 30, 30, 0.96)'
        );
        this.changeTextColor('#fff2ed');
        this.drawText('DELETE', rect.x, rect.y, rect.width, 'center');
        this.resetTextColor();
    };

    Window_NameEdit.prototype.refresh = function() {
        _Window_NameEdit_refresh.call(this);
        this.drawDeleteButton();
    };

    var _Window_NameInput_processTouch =
        Window_NameInput.prototype.processTouch;

    Window_NameInput.prototype.processTouch = function() {
        if (this.isOpenAndActive() && TouchInput.isTriggered()) {
            var editWindow = this._editWindow;
            var rect = editWindow.deleteButtonRect();
            var x = editWindow.canvasToLocalX(TouchInput.x) -
                editWindow.padding;
            var y = editWindow.canvasToLocalY(TouchInput.y) -
                editWindow.padding;
            if (x >= rect.x && x < rect.x + rect.width &&
                    y >= rect.y && y < rect.y + rect.height) {
                if (editWindow.back()) {
                    SoundManager.playCancel();
                } else {
                    SoundManager.playBuzzer();
                }
                this._touching = false;
                return;
            }
        }
        _Window_NameInput_processTouch.call(this);
    };
})();
