/*:
 * @plugindesc The Last Ember - Directional dodge and stamina invulnerability.
 * @author Copilot
 * @version 1.0.0
 *
 * @param Dodge Cost
 * @desc Stamina consumed per dodge.
 * @default 20
 *
 * @param Dodge Frames
 * @desc Number of movement frames for a dodge.
 * @default 10
 *
 * @param Dodge Cooldown
 * @desc Frames before another dodge.
 * @default 30
 *
 * @help
 * Press Space to dodge in the current movement/facing direction.
 * Requires LE_Core and the directional sheets in img/dodge/.
 */

(function() {
    var parameters = PluginManager.parameters('LE_Dodge');
    var dodgeCost = Number(parameters['Dodge Cost'] || 20);
    var dodgeFrames = Number(parameters['Dodge Frames'] || 10);
    var dodgeCooldown = Number(parameters['Dodge Cooldown'] || 30);
    var animationFrameCount = 5;
    var animationFrameHeight = 192;
    var directions = {
        2: 'Down',
        4: 'Left',
        6: 'Right',
        8: 'Up'
    };
    var dodgeBitmaps = {};

    Object.keys(directions).forEach(function(direction) {
        dodgeBitmaps[direction] = ImageManager.loadBitmap(
            'img/dodge/',
            'Dodge_' + directions[direction],
            0,
            true
        );
    });

    window.LE = window.LE || {};
    window.LE.Dodge = {
        parameters: {
            dodgeCost: isNaN(dodgeCost) ? 20 : dodgeCost,
            dodgeFrames: isNaN(dodgeFrames) ? 10 : dodgeFrames,
            dodgeCooldown: isNaN(dodgeCooldown) ? 30 : dodgeCooldown
        },
        cooldown: 0,
        invulnerableFrames: 0,
        movementFrames: 0,
        direction: 2,
        animationActive: false,
        animationDuration: 0,
        animationFramesRemaining: 0,
        animationFrame: 0
    };

    function getDodgeDirection() {
        if (LE.Core.isActionKeyPressed('le_up')) {
            return 8;
        }
        if (LE.Core.isActionKeyPressed('le_left')) {
            return 4;
        }
        if (LE.Core.isActionKeyPressed('le_down')) {
            return 2;
        }
        if (LE.Core.isActionKeyPressed('le_right')) {
            return 6;
        }
        return $gamePlayer.direction();
    }

    function startDodge() {
        var save = LE.Core.ensureSaveData();
        if (LE.Dodge.cooldown > 0 ||
                save.stamina < LE.Dodge.parameters.dodgeCost) {
            AudioManager.playSe({name: 'Buzzer1', pan: 0, pitch: 100,
                volume: 70});
            return;
        }

        save.stamina -= LE.Dodge.parameters.dodgeCost;
        LE.Dodge.cooldown = LE.Dodge.parameters.dodgeCooldown;
        LE.Dodge.invulnerableFrames =
            LE.Dodge.parameters.dodgeFrames + 8;
        LE.Dodge.movementFrames = LE.Dodge.parameters.dodgeFrames;
        LE.Dodge.direction = getDodgeDirection();
        LE.Dodge.animationActive = true;
        LE.Dodge.animationDuration = Math.max(
            1,
            LE.Dodge.parameters.dodgeFrames
        );
        LE.Dodge.animationFramesRemaining =
            LE.Dodge.animationDuration;
        LE.Dodge.animationFrame = 0;
        $gamePlayer._leInvulnerable = true;
        $gamePlayer.setDirection(LE.Dodge.direction);
        $gamePlayer.setMoveSpeed(5);
        LE.Audio.playStaticSe('PlayerDodge', 100);
    }

    function updateDodge() {
        if (LE.Dodge.cooldown > 0) {
            LE.Dodge.cooldown--;
        }

        if (LE.Dodge.invulnerableFrames > 0) {
            LE.Dodge.invulnerableFrames--;
        } else {
            $gamePlayer._leInvulnerable = false;
        }

        if (LE.Dodge.animationActive) {
            if (LE.Dodge.animationFramesRemaining > 0) {
                var elapsedFrames = LE.Dodge.animationDuration -
                    LE.Dodge.animationFramesRemaining;
                LE.Dodge.animationFrame = Math.min(
                    animationFrameCount - 1,
                    Math.floor(
                        elapsedFrames * animationFrameCount /
                        LE.Dodge.animationDuration
                    )
                );
                LE.Dodge.animationFramesRemaining--;
            } else {
                LE.Dodge.animationActive = false;
            }
        }

        if (LE.Dodge.movementFrames > 0) {
            LE.Dodge.movementFrames--;
            if (!$gamePlayer.isMoving() &&
                    $gamePlayer.canPass($gamePlayer.x, $gamePlayer.y,
                        LE.Dodge.direction)) {
                $gamePlayer.moveStraight(LE.Dodge.direction);
            }
            if (LE.Dodge.movementFrames === 0) {
                $gamePlayer.setMoveSpeed(4);
            }
        }
    }

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        if ($gameMap && !$gameMap.isEventRunning()) {
            if (LE.Core.isActionKeyTriggered('le_dodge')) {
                startDodge();
            }
            updateDodge();
        } else {
            updateDodge();
        }
    };

    var _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function() {
        _Sprite_Character_update.call(this);
        if (this._character !== $gamePlayer) {
            return;
        }

        if (!this._leDodgeSprite) {
            this._leDodgeSprite = new Sprite();
            this._leDodgeSprite.anchor.x = 0.5;
            this._leDodgeSprite.anchor.y = 1;
            this._leDodgeSprite.scale.x = 0.5;
            this._leDodgeSprite.scale.y = 0.5;
            this._leDodgeSprite.visible = false;
            this.addChild(this._leDodgeSprite);
        }

        if (!LE.Dodge.animationActive) {
            this._leDodgeSprite.visible = false;
            return;
        }

        var bitmap = dodgeBitmaps[LE.Dodge.direction];
        if (this._leDodgeSprite.bitmap !== bitmap) {
            this._leDodgeSprite.bitmap = bitmap;
        }
        if (!bitmap.isReady()) {
            this._leDodgeSprite.visible = false;
            return;
        }

        var frameWidth = bitmap.width / animationFrameCount;
        this._leDodgeSprite.setFrame(
            frameWidth * LE.Dodge.animationFrame,
            0,
            frameWidth,
            animationFrameHeight
        );
        this._leDodgeSprite.visible = true;
    };
})();
