(function (root) {
  'use strict';

  var WIDTH = 360;
  var HEIGHT = 640;
  var PLATFORM_X = 180;
  var PLATFORM_TOP = 525;
  var PLATFORM_W = 214;
  var STEP_MS = 1000 / 60;
  var SHAPES = [
    { w: 68, h: 44, type: 'rect' },
    { w: 82, h: 42, type: 'trapezoid' },
    { w: 74, h: 48, type: 'hexagon' },
    { w: 58, h: 52, type: 'cut' },
    { w: 88, h: 38, type: 'trapezoid' }
  ];

  function StackGame() {
    if (!root.Matter) throw new Error('StackGame requires Matter.js 0.20 on window.Matter');
    this.Matter = root.Matter;
    this.engine = this.Matter.Engine.create({ enableSleeping: true });
    this.engine.gravity.x = 0;
    this.engine.gravity.y = 0.9;
    this.engine.positionIterations = 18;
    this.engine.velocityIterations = 16;
    this.engine.constraintIterations = 2;
    this.blocks = [];
    this.preview = null;
    this.offset = 0;
    this.score = 0;
    this.over = false;
    this._phase = 0;
    this._dropFrames = 0;
    this._stableFrames = 0;
    this._collapsedFrames = 0;
    this._highWater = PLATFORM_TOP;
    this._platform = this.Matter.Bodies.rectangle(PLATFORM_X, PLATFORM_TOP + 13, PLATFORM_W, 26, {
      isStatic: true, friction: 0.9, restitution: 0.02, label: 'stack-platform'
    });
    this.Matter.Composite.add(this.engine.world, this._platform);
    this._makePreview(0);
  }

  StackGame.prototype._makeBody = function (skin, x, y, isPreview) {
    var M = this.Matter;
    var spec = SHAPES[skin % SHAPES.length];
    var w = spec.w, h = spec.h, vertices;
    if (spec.type === 'trapezoid') {
      vertices = [{ x: -w * 0.38, y: -h / 2 }, { x: w * 0.38, y: -h / 2 },
        { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }];
    } else if (spec.type === 'hexagon') {
      vertices = [{ x: -w * 0.28, y: -h / 2 }, { x: w * 0.28, y: -h / 2 },
        { x: w / 2, y: 0 }, { x: w * 0.28, y: h / 2 },
        { x: -w * 0.28, y: h / 2 }, { x: -w / 2, y: 0 }];
    } else if (spec.type === 'cut') {
      vertices = [{ x: -w / 2, y: -h / 2 }, { x: w * 0.25, y: -h / 2 },
        { x: w / 2, y: -h * 0.2 }, { x: w / 2, y: h / 2 },
        { x: -w * 0.25, y: h / 2 }, { x: -w / 2, y: h * 0.18 }];
    } else {
      vertices = [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 },
        { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }];
    }
    var body = M.Bodies.fromVertices(x, y, [vertices], {
      label: isPreview ? 'stack-preview' : 'stack-block',
      friction: 0.82, frictionStatic: 0.95, frictionAir: 0.012,
      restitution: 0.015, density: 0.0015, sleepThreshold: 24
    }, true);
    if (Array.isArray(body)) body = body[0];
    body.skin = skin;
    body._stackSettled = false;
    return body;
  };

  StackGame.prototype._makePreview = function (skin) {
    
    var x = this.blocks.length ? (this.blocks.length % 2 ? 302 : 58) : 180;
    this.preview = this._makeBody(skin, x, 165 - this.offset, true);
    this._phase = (x - 180) / 122 * Math.PI / 0.052;
  };

  StackGame.prototype.reset = function () {
    var M = this.Matter;
    M.Composite.clear(this.engine.world, false);
    this.engine = M.Engine.create({ enableSleeping: true });
    this.engine.gravity.x = 0;
    this.engine.gravity.y = 0.9;
    this.engine.positionIterations = 18;
    this.engine.velocityIterations = 16;
    this.engine.constraintIterations = 2;
    this.blocks = [];
    this.preview = null;
    this.offset = 0;
    this.score = 0;
    this.over = false;
    this._phase = 0;
    this._dropFrames = 0;
    this._stableFrames = 0;
    this._collapsedFrames = 0;
    this._highWater = PLATFORM_TOP;
    this._platform = M.Bodies.rectangle(PLATFORM_X, PLATFORM_TOP + 13, PLATFORM_W, 26, {
      isStatic: true, friction: 0.9, restitution: 0.02, label: 'stack-platform'
    });
    M.Composite.add(this.engine.world, this._platform);
    this._makePreview(0);
    return this;
  };

  StackGame.prototype.drop = function () {
    if (this.over || !this.preview) return false;
    var body = this.preview;
    body.label = 'stack-block';
    this.preview = null;
    this.blocks.push(body);
    this.Matter.Composite.add(this.engine.world, body);
    this._dropFrames = 0;
    this._stableFrames = 0;
    this._phase = 0;
    return true;
  };

  StackGame.prototype._end = function () {
    this.over = true;
    this.preview = null;
  };

  StackGame.prototype.step = function () {
    if (this.over) return;
    var M = this.Matter;
    for (var tick = 0; tick < 2; tick++) M.Engine.update(this.engine, STEP_MS / 2);

    if (this.preview) {
      this._phase += 1;
      var minX = 58;
      var maxX = 302;
      var mid = (minX + maxX) / 2;
      var amp = (maxX - minX) / 2;
      M.Body.setPosition(this.preview, {
        x: mid + amp * Math.sin(this._phase * 0.026),
        y: 165 - this.offset
      });
      M.Body.setVelocity(this.preview, { x: 0, y: 0 });
      M.Body.setAngularVelocity(this.preview, 0);
    }

    var active = null;
    var lowestTop = PLATFORM_TOP;
    for (var i = 0; i < this.blocks.length; i += 1) {
      var b = this.blocks[i];
      if (!b._stackSettled) active = b;
      if (b.bounds.min.y < lowestTop) lowestTop = b.bounds.min.y;
      if (b.position.x < -45 || b.position.x > WIDTH + 45 || b.position.y > PLATFORM_TOP + 57) {
        this._end();
        return;
      }
    }

    if (active) {
      this._dropFrames += 1;
      var speed = Math.abs(active.velocity.x) + Math.abs(active.velocity.y) + Math.abs(active.angularVelocity) * 12;
      if (speed < 0.62 && active.position.y < PLATFORM_TOP + 500) this._stableFrames += 1;
      else this._stableFrames = 0;
      if (this._stableFrames >= 24) {
        active._stackSettled = true;
        this._highWater = Math.min(this._highWater, active.bounds.min.y);
        this.score = Math.max(this.score, Math.floor(Math.max(0, PLATFORM_TOP - this._highWater) / 10));
        var nextSkin = Math.floor(Math.random() * SHAPES.length);
        this._makePreview(nextSkin);
      } else if (this._dropFrames > 600) {
        this._end();
        return;
      }
    }

    // A settled stack that continues moving for a while has toppled rather than settled.
    var towerTop = PLATFORM_TOP;
    var unstable = false;
    for (var j = 0; j < this.blocks.length; j += 1) {
      var block = this.blocks[j];
      if (block._stackSettled) {
        if (block.bounds.min.y < towerTop) towerTop = block.bounds.min.y;
        if (Math.abs(block.velocity.x) + Math.abs(block.velocity.y) > 1.8 || Math.abs(block.angularVelocity) > 0.09) unstable = true;
      }
    }
    if (unstable) this._collapsedFrames += 1;
    else this._collapsedFrames = Math.max(0, this._collapsedFrames - 2);
    if (this._collapsedFrames > 18 || towerTop > this._highWater + 34) {
      this._end();
      return;
    }

    var targetOffset = Math.max(0, 250 - towerTop);
    // Positive offset is added to world y by the renderer; the preview counter-shifts in world space.
    if (targetOffset > this.offset) {
      var cameraDelta = targetOffset - this.offset;
      this.offset += Math.min(cameraDelta, Math.max(0.12, cameraDelta * 0.075));
    }
    if (this.preview) {
      M.Body.setPosition(this.preview, { x: this.preview.position.x, y: 165 - this.offset });
      M.Body.setVelocity(this.preview, { x: 0, y: 0 });
    }
  };

  root.StackGame = StackGame;
}(typeof window !== 'undefined' ? window : this));



