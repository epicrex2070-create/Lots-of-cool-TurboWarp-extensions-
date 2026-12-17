
(function (Scratch) {
  "use strict";

  if (!Scratch.extensions.unsandboxed) {
    throw new Error("3D Lighting Engine requires an unsandboxed extension.");
  }

  const THREE_URL =
    "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";

  const engine = {
    lights: {},
    groups: {},
    presets: {},
    nextId: 1,
    preview: null,
    renderer: null,
    scene: null,
    camera: null,
    running: false,
    visible: false,
    time: 0,
    lastTime: 0,
    animationFrame: null,
    THREE: null,
    error: "",
    ui: null,
    canvas: null,
    meshes: {},
    lightObjects: {},
    floor: null
  };

  const presetNames = [
    "Moonlight", "Sunset", "Cyberpunk", "Horror",
    "Studio", "Concert", "Candlelight", "Fire",
    "Underwater", "Arctic", "Dream", "Arcade",
    "Police Lights", "Rainbow", "Sunrise", "Overcast",
    "Haunted House", "Golden Hour", "Sci-Fi", "Custom"
  ];

  const presetColors = {
    "Moonlight": ["#5577ff", "#aabaff"],
    "Sunset": ["#ff6b25", "#ffbd48"],
    "Cyberpunk": ["#ff00dd", "#00eaff"],
    "Horror": ["#39ff32", "#164b20"],
    "Studio": ["#ffffff", "#b9d7ff"],
    "Concert": ["#ff1744", "#ff9800"],
    "Candlelight": ["#ff9b39", "#ffdc85"],
    "Fire": ["#ff2700", "#ffb000"],
    "Underwater": ["#00d9ff", "#0066ff"],
    "Arctic": ["#b9f5ff", "#ffffff"],
    "Dream": ["#da85ff", "#ffb7e9"],
    "Arcade": ["#00ff80", "#ff00ff"],
    "Police Lights": ["#ff0000", "#0055ff"],
    "Rainbow": ["#ff00ff", "#00ffff"],
    "Sunrise": ["#ffb15e", "#fff0a0"],
    "Overcast": ["#a8b4c7", "#dce5ef"],
    "Haunted House": ["#a000ff", "#3bff00"],
    "Golden Hour": ["#ffbf50", "#ffdf9b"],
    "Sci-Fi": ["#00eaff", "#8855ff"],
    "Custom": ["#ffffff", "#ffffff"]
  };

  function getLight(name) {
    return engine.lights[String(name)] || null;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function number(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function createLight(name) {
    name = String(name || "Light " + engine.nextId);

    if (engine.lights[name]) {
      deleteLight(name);
    }

    const light = {
      name: name,
      id: engine.nextId++,

      x: 0,
      y: 3,
      z: 0,

      dx: 0,
      dy: -1,
      dz: 0,

      color: "#ffffff",
      intensity: 2,
      range: 15,

      style: "Point",
      enabled: true,

      group: "Default",

      angle: 45,
      softness: 0.7,

      movement: "None",
      speed: 1,
      phase: Math.random() * Math.PI * 2,

      baseX: 0,
      baseY: 3,
      baseZ: 0,

      baseIntensity: 2,

      flicker: 0.15,
      pulse: 0.5,

      object: null,
      helper: null,
      target: null,
      marker: null
    };

    engine.lights[name] = light;

    if (engine.scene) {
      createLightObjects(light);
    }

    return light;
  }

  function deleteLight(name) {
    const light = getLight(name);
    if (!light) return;

    removeLightObjects(light);
    delete engine.lights[String(name)];
  }

  function removeLightObjects(light) {
    if (!engine.scene) return;

    const objects = [
      light.object,
      light.helper,
      light.target,
      light.marker
    ];

    objects.forEach(obj => {
      if (obj && obj.parent) {
        obj.parent.remove(obj);
      }
    });

    light.object = null;
    light.helper = null;
    light.target = null;
    light.marker = null;
  }

  function color(value) {
    try {
      return new engine.THREE.Color(value);
    } catch (e) {
      return new engine.THREE.Color("#ffffff");
    }
  }

  function createLightObjects(light) {
    if (!engine.THREE || !engine.scene) return;

    removeLightObjects(light);

    const THREE = engine.THREE;

    if (light.style === "Point") {
      light.object = new THREE.PointLight(
        color(light.color),
        light.intensity,
        light.range
      );
    } else if (light.style === "Spotlight") {
      light.object = new THREE.SpotLight(
        color(light.color),
        light.intensity,
        light.range,
        THREE.MathUtils.degToRad(light.angle),
        light.softness,
        2
      );
    } else if (light.style === "Directional") {
      light.object = new THREE.DirectionalLight(
        color(light.color),
        light.intensity
      );
    } else if (light.style === "Ambient") {
      light.object = new THREE.PointLight(
        color(light.color),
        light.intensity,
        light.range
      );
    } else {
      light.object = new THREE.PointLight(
        color(light.color),
        light.intensity,
        light.range
      );
    }

    light.object.castShadow = true;

    light.object.position.set(
      light.x,
      light.y,
      light.z
    );

    engine.scene.add(light.object);

    if (light.style === "Spotlight" ||
        light.style === "Directional") {

      light.target = new THREE.Object3D();
      engine.scene.add(light.target);

      light.object.target = light.target;
    }

    const markerGeometry = new THREE.SphereGeometry(0.12, 12, 12);

    const markerMaterial = new THREE.MeshBasicMaterial({
      color: color(light.color)
    });

    light.marker = new THREE.Mesh(
      markerGeometry,
      markerMaterial
    );

    light.marker.position.set(
      light.x,
      light.y,
      light.z
    );

    engine.scene.add(light.marker);

    updateLightObject(light);
  }

  function updateLightObject(light) {
    if (!light.object) return;

    const THREE = engine.THREE;

    light.object.position.set(
      light.x,
      light.y,
      light.z
    );

    light.object.color.copy(color(light.color));

    light.object.intensity = light.enabled
      ? light.intensity
      : 0;

    if (light.style === "Point" ||
        light.style === "Spotlight" ||
        light.style === "Ambient") {
      light.object.distance = light.range;
    }

    if (light.style === "Spotlight") {
      light.object.angle =
        THREE.MathUtils.degToRad(light.angle);

      light.object.penumbra = light.softness;
    }

    if (light.marker) {
      light.marker.position.set(
        light.x,
        light.y,
        light.z
      );

      light.marker.material.color.copy(color(light.color));

      light.marker.visible = light.enabled;
    }

    if (light.target) {
      light.target.position.set(
        light.x + light.dx,
        light.y + light.dy,
        light.z + light.dz
      );
    }
  }

  function loadPreset(name) {
    const colors = presetColors[name] || presetColors.Custom;

    Object.keys(engine.lights).forEach(deleteLight);

    const a = createLight("Preset Light 1");
    a.color = colors[0];
    a.x = -3;
    a.y = 5;
    a.z = 2;
    a.intensity = 3;
    a.range = 15;
    a.style = "Spotlight";
    a.dx = 0.4;
    a.dy = -1;
    a.dz = -0.3;

    const b = createLight("Preset Light 2");
    b.color = colors[1];
    b.x = 3;
    b.y = 4;
    b.z = -2;
    b.intensity = 2;
    b.range = 12;
    b.style = "Point";

    if (name === "Rainbow") {
      const rainbow = [
        "#ff0000", "#ff8800", "#ffff00",
        "#00ff00", "#00ccff", "#4400ff",
        "#ff00ff"
      ];

      rainbow.forEach((c, i) => {
        const l = createLight("Rainbow " + (i + 1));
        const angle = i * Math.PI * 2 / 7;

        l.x = Math.cos(angle) * 5;
        l.z = Math.sin(angle) * 5;
        l.y = 4;
        l.color = c;
        l.intensity = 2;
        l.range = 15;
        l.movement = "Orbit";
      });
    }

    if (name === "Police Lights") {
      a.movement = "Flash";
      b.movement = "Flash";
      b.phase = Math.PI;
    }

    if (name === "Fire" || name === "Candlelight") {
      a.movement = "Flicker";
      b.movement = "Flicker";
    }

    if (name === "Concert") {
      a.movement = "Sweep";
      b.movement = "Sweep";
    }

    if (name === "Dream" || name === "Sci-Fi") {
      a.movement = "Pulse";
      b.movement = "Pulse";
    }

    if (name === "Custom") {
      a.color = "#ffffff";
      b.color = "#ffffff";
    }

    updateAll();
  }

  function updateAll() {
    Object.values(engine.lights).forEach(updateLightObject);
  }

  function setPosition(light, x, y, z) {
    light.x = number(x, 0);
    light.y = number(y, 0);
    light.z = number(z, 0);

    light.baseX = light.x;
    light.baseY = light.y;
    light.baseZ = light.z;

    updateLightObject(light);
  }

  function setDirection(light, x, y, z) {
    light.dx = number(x, 0);
    light.dy = number(y, -1);
    light.dz = number(z, 0);

    updateLightObject(light);
  }

  function setMovement(light, type, speed) {
    light.movement = type;
    light.speed = number(speed, 1);

    light.baseX = light.x;
    light.baseY = light.y;
    light.baseZ = light.z;
  }

  function animateLight(light, t) {
    const s = t * light.speed + light.phase;

    light.x = light.baseX;
    light.y = light.baseY;
    light.z = light.baseZ;
    light.intensity = light.baseIntensity;

    switch (light.movement) {
      case "Orbit":
        light.x = light.baseX + Math.cos(s) * 3;
        light.z = light.baseZ + Math.sin(s) * 3;
        break;

      case "Sweep":
        light.x = light.baseX + Math.sin(s) * 5;
        break;

      case "Vertical":
        light.y = light.baseY + Math.sin(s) * 2;
        break;

      case "Horizontal":
        light.x = light.baseX + Math.sin(s) * 3;
        break;

      case "Pulse":
        light.intensity =
          light.baseIntensity *
          (1 - light.pulse + light.pulse * (0.5 + 0.5 * Math.sin(s)));
        break;

      case "Flash":
        light.intensity =
          Math.sin(s) > 0 ? light.baseIntensity : 0;
        break;

      case "Flicker":
        light.intensity =
          light.baseIntensity *
          (1 - light.flicker * Math.random());
        break;
    }

    updateLightObject(light);
  }

  function createScene() {
    const THREE = engine.THREE;

    engine.scene = new THREE.Scene();
    engine.scene.background = new THREE.Color("#080814");

    engine.camera = new THREE.PerspectiveCamera(
      55,
      engine.canvas.clientWidth / engine.canvas.clientHeight,
      0.1,
      1000
    );

    engine.camera.position.set(10, 9, 14);
    engine.camera.lookAt(0, 1, 0);

    const ambient = new THREE.AmbientLight("#ffffff", 0.15);
    engine.scene.add(ambient);

    const floorGeometry = new THREE.PlaneGeometry(30, 30);

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: "#222233",
      roughness: 0.8,
      metalness: 0.1
    });

    engine.floor = new THREE.Mesh(
      floorGeometry,
      floorMaterial
    );

    engine.floor.rotation.x = -Math.PI / 2;
    engine.floor.position.y = 0;
    engine.floor.receiveShadow = true;

    engine.scene.add(engine.floor);

    const grid = new THREE.GridHelper(
      30, 30, "#7550a0", "#403050"
    );

    grid.position.y = 0.01;
    engine.scene.add(grid);

    const boxGeometry = new THREE.BoxGeometry(2, 2, 2);

    const boxMaterial = new THREE.MeshStandardMaterial({
      color: "#7777aa",
      roughness: 0.4
    });

    const box = new THREE.Mesh(boxGeometry, boxMaterial);
    box.position.set(0, 1, 0);
    box.castShadow = true;
    box.receiveShadow = true;

    engine.scene.add(box);

    const sphereGeometry = new THREE.SphereGeometry(1, 32, 32);

    const sphereMaterial = new THREE.MeshStandardMaterial({
      color: "#aaaaaa",
      roughness: 0.25,
      metalness: 0.3
    });

    const sphere = new THREE.Mesh(
      sphereGeometry,
      sphereMaterial
    );

    sphere.position.set(4, 1, 0);
    sphere.castShadow = true;
    sphere.receiveShadow = true;

    engine.scene.add(sphere);

    const cylinderGeometry = new THREE.CylinderGeometry(
      0.8, 0.8, 2, 32
    );

    const cylinder = new THREE.Mesh(
      cylinderGeometry,
      boxMaterial
    );

    cylinder.position.set(-4, 1, 0);
    cylinder.castShadow = true;
    cylinder.receiveShadow = true;

    engine.scene.add(cylinder);

    Object.values(engine.lights).forEach(createLightObjects);
  }

  function createUI() {
    if (engine.ui) {
      engine.ui.style.display = "flex";
      engine.visible = true;
      return;
    }

    const ui = document.createElement("div");

    ui.style.cssText = `
      position:fixed;
      z-index:9999999;
      left:4%;
      top:4%;
      width:92%;
      height:92%;
      display:flex;
      flex-direction:column;
      background:#100d1c;
      border:2px solid #7545bd;
      border-radius:12px;
      box-shadow:0 0 40px #000;
      overflow:hidden;
      color:white;
      font-family:Arial,sans-serif;
    `;

    ui.innerHTML = `
      <div style="
        display:flex;
        gap:10px;
        align-items:center;
        padding:12px;
        background:#211736;
      ">
        <b style="color:#c8aaff;font-size:20px">
          3D LIGHTING PREVIEW
        </b>

        <button id="light-start">START</button>
        <button id="light-stop">STOP</button>
        <button id="light-close" style="margin-left:auto">
          CLOSE MENU
        </button>
      </div>

      <div style="flex:1;min-height:0;position:relative">
        <canvas id="light-canvas"
          style="width:100%;height:100%;display:block"></canvas>

        <div id="light-status"
          style="position:absolute;bottom:10px;left:10px;
          color:#bbaaff;font-size:12px">
          Preview ready
        </div>
      </div>
    `;

    document.body.appendChild(ui);

    const css = document.createElement("style");

    css.textContent = `
      #light-start,#light-stop,#light-close {
        background:#7044ad;
        border:0;
        color:white;
        border-radius:6px;
        padding:10px 16px;
        cursor:pointer;
        font-weight:bold;
      }

      #light-start:hover,#light-stop:hover,#light-close:hover {
        background:#9368d8;
      }
    `;

    document.head.appendChild(css);

    engine.ui = ui;
    engine.canvas = ui.querySelector("#light-canvas");

    ui.querySelector("#light-start").onclick = startPreview;
    ui.querySelector("#light-stop").onclick = stopPreview;

    ui.querySelector("#light-close").onclick = () => {
      stopPreview();
      ui.style.display = "none";
      engine.visible = false;
    };

    engine.visible = true;
  }

  function loadThree(callback) {
    if (engine.THREE) {
      callback();
      return;
    }

    if (window.THREE) {
      engine.THREE = window.THREE;
      callback();
      return;
    }

    const existing = document.querySelector(
      'script[data-lighting-three="true"]'
    );

    if (existing) {
      existing.addEventListener("load", () => {
        engine.THREE = window.THREE;
        callback();
      });

      existing.addEventListener("error", () => {
        engine.error = "Could not load Three.js.";
      });

      return;
    }

    const script = document.createElement("script");
    script.src = THREE_URL;
    script.dataset.lightingThree = "true";

    script.onload = () => {
      engine.THREE = window.THREE;
      callback();
    };

    script.onerror = () => {
      engine.error = "Could not load Three.js. Check your internet connection.";
      const status = engine.ui?.querySelector("#light-status");
      if (status) status.textContent = engine.error;
    };

    document.head.appendChild(script);
  }

  function startPreview() {
    createUI();

    loadThree(() => {
      if (!engine.renderer) {
        engine.renderer = new engine.THREE.WebGLRenderer({
          canvas: engine.canvas,
          antialias: true
        });

        engine.renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, 2)
        );

        engine.renderer.shadowMap.enabled = true;
        engine.renderer.shadowMap.type =
          engine.THREE.PCFSoftShadowMap;

        engine.renderer.setSize(
          engine.canvas.clientWidth,
          engine.canvas.clientHeight,
          false
        );

        createScene();
      }

      engine.running = true;

      const status = engine.ui.querySelector("#light-status");
      status.textContent = "3D Preview Running";

      animate();
    });
  }

  function stopPreview() {
    engine.running = false;

    if (engine.animationFrame) {
      cancelAnimationFrame(engine.animationFrame);
      engine.animationFrame = null;
    }

    const status = engine.ui?.querySelector("#light-status");

    if (status) {
      status.textContent = "Preview Stopped";
    }
  }

  function animate() {
    if (!engine.running) return;

    engine.animationFrame = requestAnimationFrame(animate);

    const t = performance.now() / 1000;

    Object.values(engine.lights).forEach(l => {
      if (l.movement !== "None") {
        animateLight(l, t);
      }
    });

    if (engine.renderer && engine.scene && engine.camera) {
      const width = engine.canvas.clientWidth;
      const height = engine.canvas.clientHeight;

      if (width > 0 && height > 0) {
        engine.camera.aspect = width / height;
        engine.camera.updateProjectionMatrix();

        engine.renderer.setSize(width, height, false);

        engine.renderer.render(
          engine.scene,
          engine.camera
        );
      }
    }
  }

  class LightingExtension {
    getInfo() {
      return {
        id: "real3dlighting",
        name: "3D Lighting Engine",
        color1: "#7545bd",
        color2: "#6137a3",
        color3: "#472779",

        blocks: [
          {
            opcode: "spawn",
            blockType: Scratch.BlockType.COMMAND,
            text: "spawn light named [NAME]",
            arguments: {
              NAME: {
                type: Scratch.ArgumentType.STRING,
                defaultValue: "MainLight"
              }
            }
          },

          {
            opcode: "delete",
            blockType: Scratch.BlockType.COMMAND,
            text: "delete light [NAME]",
            arguments: {
              NAME: {
                type: Scratch.ArgumentType.STRING,
                defaultValue: "MainLight"
              }
            }
          },

          {
            opcode: "position",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] x [X] y [Y] z [Z]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              X: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0},
              Y: {type: Scratch.ArgumentType.NUMBER, defaultValue: 5},
              Z: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0}
            }
          },

          {
            opcode: "direction",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] direction x [X] y [Y] z [Z]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              X: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0},
              Y: {type: Scratch.ArgumentType.NUMBER, defaultValue: -1},
              Z: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0}
            }
          },

          {
            opcode: "setColor",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] color [COLOR]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              COLOR: {type: Scratch.ArgumentType.COLOR, defaultValue: "#ff00ff"}
            }
          },

          {
            opcode: "setIntensity",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] intensity [VALUE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              VALUE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 2}
            }
          },

          {
            opcode: "setRange",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] range [VALUE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              VALUE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 15}
            }
          },

          {
            opcode: "setStyle",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] style [STYLE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              STYLE: {type: Scratch.ArgumentType.STRING, menu: "styles", defaultValue: "Point"}
            }
          },

          {
            opcode: "setEnabled",
            blockType: Scratch.BlockType.COMMAND,
            text: "turn light [NAME] [STATE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              STATE: {type: Scratch.ArgumentType.STRING, menu: "states", defaultValue: "on"}
            }
          },

          {
            opcode: "setMovement",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] movement [TYPE] speed [SPEED]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              TYPE: {type: Scratch.ArgumentType.STRING, menu: "movements", defaultValue: "Orbit"},
              SPEED: {type: Scratch.ArgumentType.NUMBER, defaultValue: 1}
            }
          },

          {
            opcode: "setAngle",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] spotlight angle [ANGLE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              ANGLE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 45}
            }
          },

          {
            opcode: "setSoftness",
            blockType: Scratch.BlockType.COMMAND,
            text: "set light [NAME] softness [VALUE]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              VALUE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 0.7}
            }
          },

          {
            opcode: "createGroup",
            blockType: Scratch.BlockType.COMMAND,
            text: "create light group [GROUP]",
            arguments: {
              GROUP: {type: Scratch.ArgumentType.STRING, defaultValue: "Main"}
            }
          },

          {
            opcode: "addGroup",
            blockType: Scratch.BlockType.COMMAND,
            text: "add light [NAME] to group [GROUP]",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"},
              GROUP: {type: Scratch.ArgumentType.STRING, defaultValue: "Main"}
            }
          },

          {
            opcode: "groupColor",
            blockType: Scratch.BlockType.COMMAND,
            text: "set group [GROUP] color [COLOR]",
            arguments: {
              GROUP: {type: Scratch.ArgumentType.STRING, defaultValue: "Main"},
              COLOR: {type: Scratch.ArgumentType.COLOR, defaultValue: "#ff00ff"}
            }
          },

          {
            opcode: "groupIntensity",
            blockType: Scratch.BlockType.COMMAND,
            text: "set group [GROUP] intensity [VALUE]",
            arguments: {
              GROUP: {type: Scratch.ArgumentType.STRING, defaultValue: "Main"},
              VALUE: {type: Scratch.ArgumentType.NUMBER, defaultValue: 2}
            }
          },

          {
            opcode: "groupEnabled",
            blockType: Scratch.BlockType.COMMAND,
            text: "turn group [GROUP] lights [STATE]",
            arguments: {
              GROUP: {type: Scratch.ArgumentType.STRING, defaultValue: "Main"},
              STATE: {type: Scratch.ArgumentType.STRING, menu: "states", defaultValue: "on"}
            }
          },

          {
            opcode: "preset",
            blockType: Scratch.BlockType.COMMAND,
            text: "load lighting preset [PRESET]",
            arguments: {
              PRESET: {type: Scratch.ArgumentType.STRING, menu: "presets", defaultValue: "Moonlight"}
            }
          },

          {
            opcode: "openPreview",
            blockType: Scratch.BlockType.COMMAND,
            text: "open 3D lighting menu"
          },

          {
            opcode: "startPreview",
            blockType: Scratch.BlockType.COMMAND,
            text: "start 3D preview"
          },

          {
            opcode: "stopPreview",
            blockType: Scratch.BlockType.COMMAND,
            text: "stop 3D preview"
          },

          {
            opcode: "closePreview",
            blockType: Scratch.BlockType.COMMAND,
            text: "close 3D menu"
          },

          {
            opcode: "exists",
            blockType: Scratch.BlockType.BOOLEAN,
            text: "light [NAME] exists?",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"}
            }
          },

          {
            opcode: "lightCount",
            blockType: Scratch.BlockType.REPORTER,
            text: "number of lights"
          },

          {
            opcode: "lightData",
            blockType: Scratch.BlockType.REPORTER,
            text: "light [NAME] data",
            arguments: {
              NAME: {type: Scratch.ArgumentType.STRING, defaultValue: "MainLight"}
            }
          },

          {
            opcode: "allData",
            blockType: Scratch.BlockType.REPORTER,
            text: "all light data"
          }
        ],

        menus: {
          styles: ["Point", "Spotlight", "Directional", "Ambient"],
          states: ["on", "off"],
          movements: ["None", "Orbit", "Sweep", "Pulse", "Flash", "Flicker", "Vertical", "Horizontal"],
          presets: presetNames
        }
      };
    }

    spawn(args) {
      createLight(args.NAME);
    }

    delete(args) {
      deleteLight(args.NAME);
    }

    position(args) {
      const l = getLight(args.NAME);
      if (l) setPosition(l, args.X, args.Y, args.Z);
    }

    direction(args) {
      const l = getLight(args.NAME);
      if (l) setDirection(l, args.X, args.Y, args.Z);
    }

    setColor(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.color = args.COLOR;
        updateLightObject(l);
      }
    }

    setIntensity(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.intensity = number(args.VALUE, 1);
        l.baseIntensity = l.intensity;
        updateLightObject(l);
      }
    }

    setRange(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.range = number(args.VALUE, 15);
        updateLightObject(l);
      }
    }

    setStyle(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.style = args.STYLE;
        if (engine.scene) createLightObjects(l);
      }
    }

    setEnabled(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.enabled = args.STATE === "on";
        updateLightObject(l);
      }
    }

    setMovement(args) {
      const l = getLight(args.NAME);
      if (l) setMovement(l, args.TYPE, args.SPEED);
    }

    setAngle(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.angle = clamp(number(args.ANGLE, 45), 1, 180);
        updateLightObject(l);
      }
    }

    setSoftness(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.softness = clamp(number(args.VALUE, 0.7), 0, 1);
        updateLightObject(l);
      }
    }

    createGroup(args) {
      engine.groups[args.GROUP] = true;
    }

    addGroup(args) {
      const l = getLight(args.NAME);
      if (l) {
        l.group = args.GROUP;
        engine.groups[args.GROUP] = true;
      }
    }

    groupColor(args) {
      Object.values(engine.lights).forEach(l => {
        if (l.group === args.GROUP) {
          l.color = args.COLOR;
          updateLightObject(l);
        }
      });
    }

    groupIntensity(args) {
      Object.values(engine.lights).forEach(l => {
        if (l.group === args.GROUP) {
          l.intensity = number(args.VALUE, 1);
          l.baseIntensity = l.intensity;
          updateLightObject(l);
        }
      });
    }

    groupEnabled(args) {
      Object.values(engine.lights).forEach(l => {
        if (l.group === args.GROUP) {
          l.enabled = args.STATE === "on";
          updateLightObject(l);
        }
      });
    }

    preset(args) {
      loadPreset(args.PRESET);
    }

    openPreview() {
      createUI();
      startPreview();
    }

    startPreview() {
      startPreview();
    }

    stopPreview() {
      stopPreview();
    }

    closePreview() {
      stopPreview();

      if (engine.ui) {
        engine.ui.style.display = "none";
        engine.visible = false;
      }
    }

    exists(args) {
      return !!getLight(args.NAME);
    }

    lightCount() {
      return Object.keys(engine.lights).length;
    }

    lightData(args) {
      const l = getLight(args.NAME);
      return l ? JSON.stringify(l) : "{}";
    }

    allData() {
      return JSON.stringify(engine.lights);
    }
  }

  Scratch.extensions.register(new LightingExtension());

})(Scratch);
