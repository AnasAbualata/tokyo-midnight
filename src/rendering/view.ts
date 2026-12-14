import { playWidth, playHeight } from "../ui/touch";
import * as T from "three";
import { Race } from "../core/race";
import { model } from "../vehicles/model";
import { glow } from "./mesh";
import { skyline, signs } from "../environment/city";
import { road, brightness } from "../environment/road";
import { angle, approach, clamp } from "../config/car";
import { at, project } from "../track/route";
import { Effects } from "./effects";
import { Options } from "../config/options";
export class View {
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector("#road")!,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  camera = new T.PerspectiveCamera(56, 1, 0.28, 800);
  scene = new T.Scene();
  sky = skyline(this.scene);
  halo = glow();
  models = [0, 1, 2].map((id) => model(id, this.halo));
  fx: Effects;
  target = new T.WebGLRenderTarget(1, 1, {
    magFilter: T.NearestFilter,
    minFilter: T.NearestFilter,
  });
  post = new T.Scene();
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  screen = { value: new T.Vector2() };
  snap = { value: 1 };
  dither = { value: 1 };
  mode = 0;
  heading = 0;
  back = 7.2;
  height = 2.18;
  pitch = 0.083;
  fov = 53;
  textures = new Set<T.Texture>();
  constructor(
    public race: Race,
    public opt: Options,
  ) {
    this.fx = new Effects(this.scene, race);
    road(this.scene, this.halo);
    signs(this.scene);
    this.models.forEach((m) => this.scene.add(m.root));
    this.scene.fog = new T.FogExp2(0x151a30, 0.004);
    this.scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      for (const mat of Array.isArray(obj.material)
        ? obj.material
        : [obj.material]) {
        if (!mat.isMeshBasicMaterial) continue;
        if (mat.map && mat.map !== this.halo) this.textures.add(mat.map);
        mat.onBeforeCompile = (s: T.WebGLProgramParametersWithUniforms) => {
          s.uniforms.uScreen = this.screen;
          s.uniforms.uSnap = this.snap;
          s.vertexShader =
            "uniform vec2 uScreen;uniform float uSnap;\n" +
            s.vertexShader.replace(
              "#include <project_vertex>",
              `#include <project_vertex>
 if(gl_Position.w>0.3){
 vec2 xy=gl_Position.xy/gl_Position.w*uScreen;
 gl_Position.xy=mix(xy,floor(xy+.5),uSnap*.52)*gl_Position.w/uScreen;
 }`,
            );
        };
      }
    });
    this.post.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: { tex: { value: this.target.texture }, dith: this.dither },
          vertexShader:
            "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader: `varying vec2 v;uniform sampler2D tex;uniform float dith;
 void main(){
 vec3 rgb=texture2D(tex,v).rgb;
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 vec2 m=mod(floor(gl_FragCoord.xy),2.);
 float d=(m.x*2.+m.y*3.-4.*m.x*m.y)/4.;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,floor(gl_FragColor.rgb*63.+d+.125)/63.,dith);
 }`,
        }),
      ),
    );
    this.configure();
  }
  configure() {
    const o = this.opt,
      h = o.resolution,
      w = Math.round((h * playWidth()) / playHeight());
    this.renderer.setSize(w, h, false);
    this.target.setSize(w, h);
    this.screen.value.set(w, h);
    this.camera.aspect = w / h;
    this.snap.value = +o.snap;
    this.dither.value = +o.dither;
    this.scene.fog = new T.FogExp2(0x171c32, 1.45 / o.distance);
    document.querySelector<HTMLElement>("#scan")!.hidden = !o.crt;
    for (const tex of this.textures) {
      tex.magFilter = tex.minFilter = o.filter
        ? T.LinearFilter
        : T.NearestFilter;
      tex.needsUpdate = true;
    }
    this.models.forEach((m) => {
      m.shadow.visible = o.shadows !== "low";
      m.shadow.scale.setScalar(o.shadows === "high" ? 1.32 : 1);
    });
  }
  draw(alpha: number, dt: number, clock: number) {
    const g = this.race,
      c = g.cars[0],
      cam = this.camera,
      menu = g.mode === "menu";
    this.models.forEach((m, i) =>
      m.update(g.cars[i], alpha, g.time, menu ? 1.12 : brightness(g.cars[i].s)),
    );
    const player = this.models[0].root;

    this.scene.getObjectByName("gantry")!.visible = !menu;
    cam.clearViewOffset();
    if (menu) {
      const a = 0.69 + 0.072 * Math.sin(clock * 0.235),
        r = cam.aspect < 1 ? Math.max(8.1, 5.5 / cam.aspect) : 6.26;
      cam.position.set(
        r * Math.sin(a),
        1.38 + 0.15 * Math.sin(clock * 0.3),
        12 + r * Math.cos(a),
      );
      cam.fov = cam.aspect < 1 ? 52 : 40;
      cam.lookAt(0, 0.86, 12);
      const w = this.screen.value.x,
        h = this.screen.value.y;
      cam.setViewOffset(
        w,
        h,
        cam.aspect > 1 ? -w * 0.203 : 0,
        -h * (cam.aspect > 1 ? 0.084 : 0.106),
        w,
        h,
      );
      this.heading = 0;
    } else {
      const t = Math.min(1, (dt * 6 * this.opt.response) / 100);
      const h =
        -player.rotation.y + (c.u > 4 ? clamp(c.slip, -0.75, 0.75) * 0.79 : 0);
      this.heading += angle(h - this.heading) * Math.min(1, t * 1.9);
      this.back = approach(this.back, [7.2, 8.9, -0.68][this.mode], t);
      this.height = approach(this.height, [2.18, 4.22, 1.21][this.mode], t);
      this.pitch = approach(this.pitch, [0.083, 0.276, 0.068][this.mode], t);
      this.fov = approach(
        this.fov,
        (this.mode === 2 ? 68 : 53) + (c.drive.turbo ? 6 : 0) + c.speed * 0.033,
        t,
      );
      const a = this.heading,
        x = player.position.x - this.back * Math.sin(a),
        z = player.position.z + this.back * Math.cos(a);
      const pt = project(x, z, c.s, 10),
        p = at(pt.s),
        diff = clamp(pt.off, -11.44, 11.44) - pt.off;
      const j = this.opt.shake ? this.fx.shake * 0.089 : 0;
      const clearance =
        this.back > -0.5 && this.back < 3
          ? Math.max(0, 1 - Math.abs(this.back - 1.25) / 1.75)
          : 0;
      cam.position.set(
        x + diff * Math.cos(p.h),
        this.height + clearance * 0.38 + j * Math.sin(clock * 125),
        z + diff * Math.sin(p.h),
      );
      cam.rotation.set(-this.pitch, -a, j * 0.14 * Math.sin(clock * 74), "YXZ");
      cam.fov = this.fov + Math.max(0, 1 - cam.aspect) * 42;
    }
    cam.updateProjectionMatrix();
    this.sky.position.copy(cam.position);
    const r = this.renderer;
    r.setRenderTarget(this.target);
    r.render(this.scene, cam);
    r.setRenderTarget(null);
    r.render(this.post, this.flat);
  }
}
