/*:
 * @plugindesc The Last Ember - Portal and map-event labels.
 * @author Copilot
 * @help Displays portal destinations and transparent text labels for named
 * NPCs and important interactable events.
 */
(function() {
    function destinationLabel(character) {
        if (!character || typeof character.event !== 'function' ||
                character.characterName() !== '!Crystal') {
            return '';
        }

        var event = character.event();
        if (event.name === 'World Map Shrine') {
            return 'World Map';
        }
        var page = character.page();
        var transfer = page && page.list.filter(function(command) {
            return command.code === 201;
        })[0];

        if (transfer) {
            if (transfer.parameters[0] === 0 &&
                    $dataMapInfos[transfer.parameters[1]]) {
                var destination = $dataMapInfos[transfer.parameters[1]].name;
                var trial = destination.match(/^Chapter\s+(\d+)\s*-/i);
                return trial ? 'Chapter ' + trial[1] + ' Trial' : destination;
            }
            return event.name.replace(
                /\s+(Exit|Return Gate|Trial Gate)$/i, ''
            ) || 'Portal';
        }

        if (event.name === 'Endings Exit') {
            return 'Endings';
        }

        return '';
    }

    function makeLabel(text, style) {
        var width = Math.max(112, Math.min(220, text.length * 9 + 24));
        var height = 28;
        var bitmap = new Bitmap(width, height);
        bitmap.fontFace = 'GameFont';
        bitmap.fontSize = 14;
        bitmap.textColor = '#fff4d1';
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.9)';
        bitmap.outlineWidth = style === 'portal' ? 3 : 4;
        if (style === 'portal') {
            bitmap.fillRect(0, 0, width, height, 'rgba(24, 18, 14, 0.9)');
            bitmap.fillRect(0, 0, width, 2, '#d7ad60');
            bitmap.fillRect(0, height - 2, width, 2, '#d7ad60');
        }
        bitmap.drawText(text, 4, 0, width - 8, height, 'center');

        var sprite = new Sprite(bitmap);
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 1;
        return sprite;
    }

    function hasNearbyPortal(character) {
        return $gameMap.events().some(function(other) {
            return other !== character &&
                destinationLabel(other) !== '' &&
                Math.abs(other.x - character.x) <= 3 &&
                Math.abs(other.y - character.y) <= 1;
        });
    }

    function labelFor(character) {
        var portalText = destinationLabel(character);
        if (portalText) {
            return {text: portalText, style: 'portal'};
        }
        if (!character || typeof character.event !== 'function' ||
                !character.characterName()) {
            return null;
        }

        var event = character.event();
        var page = character.page();
        if (!page || /wolf|slime|spirit|guardian|golem|dragon|bat|imp|enemy|bandit|hollow king|wisp/i.test(event.name)) {
            return null;
        }

        var resource = /^(Fallen Tree|Iron Vein|Rare Ore)(?:\s+\d+)?$/i.test(event.name);
        if (resource) {
            if (Math.max(
                    Math.abs(character.x - $gamePlayer.x),
                    Math.abs(character.y - $gamePlayer.y)
                ) > 3) {
                return null;
            }
            return {text: event.name, style: 'simple'};
        }

        var hasDialogue = page.list.some(function(command) {
            return command.code === 101;
        });
        var personSprite = /^(People[1-4]|Actor\d+|Ling walk)$/.test(
            character.characterName()
        );
        return hasDialogue || personSprite ?
            {text: event.name, style: 'simple'} : null;
    }

    var _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function() {
        _Sprite_Character_update.call(this);

        var label = labelFor(this._character);
        var key = label ? label.style + ':' + label.text : '';
        if (key !== this._leMapLabelKey) {
            if (this._leMapLabel) {
                this.removeChild(this._leMapLabel);
                this._leMapLabel = null;
            }
            this._leMapLabelKey = key;
            if (label) {
                this._leMapLabel = makeLabel(label.text, label.style);
                this.addChild(this._leMapLabel);
            }
        }

        if (!this._leMapLabel) {
            return;
        }

        var eventName = this._character.event().name;
        var height = this._frame.height || 72;
        var gap = label.style === 'portal' &&
            eventName.indexOf('Return Gate') >= 0 &&
            hasNearbyPortal(this._character) ? 32 :
            (label.style === 'portal' ? 6 : 4);
        var centerX = Math.max(
            this._leMapLabel.width / 2 + 8,
            Math.min(
                Graphics.width - this._leMapLabel.width / 2 - 8,
                this.x
            )
        );
        this._leMapLabel.x = centerX - this.x;
        this._leMapLabel.y = -height - gap;
        var frameWidth = this._frame.width || 48;
        var spriteOnScreen = this.x + frameWidth / 2 >= 0 &&
            this.x - frameWidth / 2 <= Graphics.width &&
            this.y >= 0 && this.y - height <= Graphics.height;
        this._leMapLabel.visible = this.visible && spriteOnScreen;
    };
})();
