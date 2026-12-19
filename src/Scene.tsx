import { useMemo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "three";
import type { Options } from "./config";
import { vehicle, dispose } from "./model";
import { skyDome } from "./sky";
import { landscape } from "./world";
import { wrap } from "./track";
import type { Race } from "./physics";
import { controls } from "./input";
import { audio } from "./audio";
type Props = {
  o: Options;
  r?: Race;
  garage: boolean;
  paused: boolean;
  tick: () => void;
};
function useModel(o: Options) {
  const style = o.custom[o.car],
    car = useMemo(() => vehicle(o.car, style), [style, o.car]);
  useEffect(() => () => dispose(car.root), [car]);
  return car;
}
function Studio({ o, garage }: Props) {
  const car = useModel(o);
  const { size, camera } = useThree();
  const portrait = size.width / size.height < 1;
  const angle = useRef(0.84);
  const walls = useRef<T.Group>(null);
  useEffect(() => {
    const z =
      camera instanceof T.PerspectiveCamera
        ? Math.max(5.7, 6.9 / camera.aspect)
        : 6;
    camera.position.set(-z, 2, -z);
    camera.lookAt(0, 0.6, 0);
  }, [camera]);
  useFrame(({ clock }) => {
    audio(o);
    if (!garage) {
      if (!o.reduced)
        angle.current = 0.88 + 0.16 * Math.sin(clock.elapsedTime * 0.25);
      const a = angle.current,
        dist = Math.max(
          6.4,
          (portrait ? 8.2 : 12.4) / (size.width / size.height),
        );
      const dir = new T.Vector3(-Math.sin(a), 0, -Math.cos(a));
      const center = new T.Vector3(-Math.cos(a), 0, Math.sin(a)).multiplyScalar(
        portrait ? 0 : -1.41,
      );
      center.y = portrait ? 0.04 : 0.74;
      camera.position.copy(center).addScaledVector(dir, dist);
      camera.position.y = 1.68 + dist * 0.054;
      camera.lookAt(center);
    }
    // Only render wall panels on the far side, even when portrait framing
    // or garage zoom places the camera outside the studio ring.
    walls.current?.children.forEach((panel) => {
      const yaw = panel.rotation.y;
      panel.visible =
        camera.position.x * Math.sin(yaw) + camera.position.z * Math.cos(yaw) <
        1;
    });
  });
  return (
    <>
      <color attach="background" args={["#0a1422"]} />
      <fog attach="fog" args={["#111e2a", 14, 42]} />
      <primitive object={car.root} />
      <hemisphereLight intensity={1.1} color="#e1eeff" groundColor="#495362" />
      <directionalLight
        position={[-4, 6, -2]}
        intensity={1.8}
        castShadow={o.shadows}
      />
      <pointLight position={[3, 2, 2]} color="#00dcff" intensity={34} />
      <pointLight position={[-3, 2, 4]} color="#ff5211" intensity={29} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial
          color="#111b29"
          metalness={0.19}
          roughness={0.58}
        />
      </mesh>
      <gridHelper args={[48, 24, 0x516170, 0x384452]} position-y={0.005} />
      {[3.23, 3.29, 3.5].map((v, i) => (
        <mesh key={v} rotation-x={-Math.PI / 2} position-y={0.012}>
          <ringGeometry args={[v, v + (i === 1 ? 0.038 : 0.009), 128]} />
          <meshBasicMaterial color={i === 1 ? "#70eaff" : "#859cb3"} />
        </mesh>
      ))}
      <group ref={walls}>
        {Array.from({ length: 32 }, (_, i) => i).map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 16}>
            <group position-z={9}>
              <mesh position-y={3}>
                <boxGeometry args={[1.73, 7, 0.18]} />
                <meshStandardMaterial
                  color={i % 2 ? "#192637" : "#101b29"}
                  metalness={0.8}
                  roughness={0.35}
                />
              </mesh>
              {[0.25, 1.93, 2.02, 4.6].map((y) => (
                <mesh key={y} position={[0, y, -0.115]}>
                  <boxGeometry
                    args={[1.78, y === 1.93 ? 0.065 : 0.019, 0.025]}
                  />
                  <meshBasicMaterial
                    color={i % 8 < 2 ? "#ff5d12" : "#5eeaff"}
                  />
                </mesh>
              ))}
              {i % 4 === 0 && (
                <mesh position={[0, 3, -0.22]} rotation-z={0.32}>
                  <boxGeometry args={[0.17, 5.9, 0.08]} />
                  <meshBasicMaterial color="#edffff" />
                </mesh>
              )}
            </group>
          </group>
        ))}
      </group>
      {garage && (
        <OrbitControls
          target={[0, 0.64, 0]}
          enablePan={false}
          minDistance={3.8}
          maxDistance={24}
          maxPolarAngle={1.48}
          autoRotate={!o.reduced}
          autoRotateSpeed={1.45}
        />
      )}
    </>
  );
}
function Course({ r, o, paused, tick }: Props & { r: Race }) {
  const player = useModel(o);
  const world = useMemo(() => landscape(r), [r]);
  const sky = useMemo(
    () => skyDome(world.night, world.sunset, [3, 4].includes(o.weather)),
    [world, o.weather],
  );
  useEffect(() => () => dispose(sky), [sky]);
  const bots = useMemo(
    () => r.bots.map((b) => vehicle((o.car + b.i + 1) % 12, undefined, true)),
    [r, o.car],
  );
  const ghost = useMemo(() => {
    if (!r.ghost) return;
    const car = vehicle(o.car, undefined, true);
    car.root.traverse((a) => {
      if (a instanceof T.Mesh) {
        a.material.transparent = true;
        a.material.depthWrite = false;
        a.material.opacity = 0.24;
        a.material.color.set(0x36efff);
      }
    });
    return car;
  }, [o.car, r.ghost]);
  useEffect(
    () => () => {
      if (ghost) dispose(ghost.root);
    },
    [ghost],
  );
  const sun = useRef<T.DirectionalLight>(null);
  const particles = useMemo(
    () =>
      Array.from(
        { length: innerWidth < 700 ? 45 : 106 },
        () =>
          new T.Vector3(
            Math.random() * 30 - 15,
            Math.random() * 16,
            Math.random() * 40 - 20,
          ),
      ),
    [],
  );
  const drops = useRef<T.InstancedMesh>(null);
  const traces = useRef<T.InstancedMesh>(null),
    mark = useRef(0);
  const prev = useRef(-1);
  useEffect(
    () => () => {
      dispose(world.root);
      for (const b of bots) dispose(b.root);
    },
    [bots, world],
  );
  useFrame(({ camera }, dt) => {
    if (!paused) {
      r.advance(dt, controls(o.dead, navigator.getGamepads?.()[0]));
      tick();
    }
    audio(o, paused ? undefined : r);
    const road = r.road,
      L = road.length,
      d = road.highway ? wrap(r.d - 300, L) + 300 : r.d;
    function move(
      car: typeof player,
      dist: number,
      x: number,
      v: number,
      angle = 0,
    ) {
      const a = road.at(dist, x, 0.045);
      car.root.position.copy(a.p);
      car.root.rotation.set(a.pitch, a.yaw, 0, "YXZ");
      car.chassis.rotation.y = -angle;
      for (const wheel of car.wheels)
        if (!paused) {
          wheel.rotation.x -= (v * dt) / 0.375;
          wheel.parent!.rotation.y =
            -angle -
            (car === player && wheel.parent!.position.z < 0
              ? r.steer * 0.3
              : 0);
        }
      return a;
    }
    const { p, t, right } = move(player, d, r.x, r.v, r.angle);
    sky.position.copy(p);
    player.chassis.rotation.z =
      -r.steer * Math.min(1, Math.abs(r.v) / 18) * 0.04;
    player.chassis.rotation.x = r.tilt;
    player.led.color.set(r.o.custom[o.car].lights ? 0xeaffff : 0x415572);
    player.tail.color.set(r.v > 0 && r.tilt < -0.01 ? 0xff9988 : 0xff0732);
    player.jets.forEach((j) => {
      j.visible = r.boost;
      j.scale.y = 0.8 + Math.random() * 0.6;
    });
    if (ghost) {
      const pose = r.ghost?.pose(r.timer);
      ghost.root.visible = !!pose && Math.abs(pose[0] + r.lap * L - r.d) > 2;
      if (pose) move(ghost, pose[0], pose[1], r.v, pose[2]);
    }
    bots.forEach((car, i) => {
      const b = r.bots[i],
        gap = road.highway ? b.d - r.d : wrap(b.d - r.d + L / 2, L) - L / 2;
      car.root.visible = Math.abs(gap) < 320;
      if (car.root.visible) move(car, d + gap, b.x, b.v);
    });
    const cam = r.rear ? 4 : r.camera;
    player.root.visible = cam !== 3;
    player.greenhouse.visible = cam !== 2;
    const narrow = camera instanceof T.PerspectiveCamera && camera.aspect < 0.8;
    const offset = [narrow ? 10 : 8, narrow ? 8 : 5.7, -1.55, -0.1, 5.8][cam];
    const view = road.at(
      d - offset,
      r.x,
      [3.45, 2.04, 0.99, 1.16, 2.35][cam],
    ).p;
    if (cam === 3) view.addScaledVector(right, -0.32);
    if (narrow && cam < 2) view.y += 1.3;
    if (o.shake && !o.reduced && !paused)
      view.y += Math.sin(r.time * 81) * (r.hit * 0.18 + (r.boost ? 0.023 : 0));
    camera.position.lerp(
      view,
      prev.current === cam && Math.abs(view.z - camera.position.z) < 18
        ? 1 - Math.exp(-dt * (cam >= 2 ? 100 : 24))
        : 1,
    );
    prev.current = cam;
    const target = road.at(
      d + (cam === 4 ? -18 : cam < 2 ? 13 : 26),
      r.x * 0.83,
      cam === 0 ? 0.48 : cam === 1 ? 0.78 : 1.04,
    ).p;
    camera.lookAt(target);
    if (camera instanceof T.PerspectiveCamera) {
      camera.fov = T.MathUtils.lerp(
        camera.fov,
        (cam < 2 ? (narrow ? 67 : 56) : 70) +
          (o.reduced ? 0 : Math.abs(r.v) * 0.11 + (r.boost ? 9 : 0)),
        Math.min(1, dt * 5),
      );
      camera.updateProjectionMatrix();
    }
    if (sun.current) {
      sun.current.position.copy(p).add(new T.Vector3(-18, 32, -12));
      sun.current.target.position.copy(p);
      sun.current.target.updateMatrixWorld();
    }
    const dummy = new T.Object3D();
    if (drops.current) {
      const rain = o.weather === 3;
      drops.current.visible = rain || r.drift || Math.abs(r.x) > 7.3;
      if (drops.current.visible)
        particles.forEach((a, i) => {
          dummy.position.copy(p);
          if (rain) {
            dummy.position.add(a);
            dummy.position.y = p.y + wrap(a.y - r.time * 27, 16) - 2;
            dummy.scale.set(0.024, 0.49, 0.024);
          } else {
            const k = wrap(a.y + r.time * 2, 1);
            dummy.position
              .addScaledVector(t, -1.6 - k * 4)
              .addScaledVector(right, (i % 2 ? 1 : -1) + a.x * k * 0.07);
            dummy.position.y += k * 0.95;
            dummy.scale.setScalar(0.12 + k * 0.45);
          }
          dummy.updateMatrix();
          drops.current!.setMatrixAt(i, dummy.matrix);
        });
      drops.current.instanceMatrix.needsUpdate = true;
    }
    if (traces.current && r.drift && !paused) {
      for (const side of [-1, 1]) {
        dummy.position
          .copy(p)
          .addScaledVector(right, 0.92 * side)
          .addScaledVector(t, -1.35);
        dummy.rotation.copy(player.root.rotation);
        dummy.updateMatrix();
        traces.current.setMatrixAt(mark.current++ % 160, dummy.matrix);
      }
      traces.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <color attach="background" args={[world.sky]} />
      <primitive attach="fog" object={world.fog} />
      <hemisphereLight
        intensity={world.night ? 1.1 : 1.65}
        color={world.night ? "#a6beff" : "#ffffff"}
        groundColor="#aba1aa"
      />
      <directionalLight
        ref={sun}
        intensity={world.night ? 0.72 : 2.15}
        color={world.sunset ? "#ffad68" : "#fff6ea"}
        castShadow={o.shadows && o.quality !== 1}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />
      <primitive object={sky} />
      <primitive object={world.root} />
      <primitive object={player.root} />
      {ghost && <primitive object={ghost.root} />}
      {bots.map((b) => (
        <primitive key={b.root.uuid} object={b.root} />
      ))}
      {o.fx && (
        <>
          <instancedMesh
            ref={drops}
            args={[undefined, undefined, particles.length]}
            frustumCulled={false}
          >
            <boxGeometry />
            <meshBasicMaterial
              transparent
              opacity={0.35}
              depthWrite={false}
              color={o.weather === 3 ? "#a8cdff" : "#dedede"}
            />
          </instancedMesh>
          <instancedMesh
            ref={traces}
            args={[undefined, undefined, 160]}
            frustumCulled={false}
          >
            <boxGeometry args={[0.22, 0.009, 1.38]} />
            <meshBasicMaterial color="#19191c" />
          </instancedMesh>
        </>
      )}
    </>
  );
}
function Stage(props: Props) {
  const { gl, scene, camera, setDpr } = useThree(),
    { o, r } = props;
  useEffect(() => {
    if (!o.reflections || o.quality === 1) return;
    const pm = new T.PMREMGenerator(gl),
      room = new RoomEnvironment(),
      env = pm.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = r ? 0.42 : 0.82;
    room.dispose();
    pm.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, o.reflections, o.quality, r]);
  useEffect(() => {
    if (camera instanceof T.PerspectiveCamera) {
      camera.fov = r ? 56 : 36;
      camera.updateProjectionMatrix();
    }
    const max = [
      navigator.hardwareConcurrency <= 4 ? 0.85 : 1.4,
      0.58,
      0.8,
      1,
      1.7,
    ][o.quality];
    let dpr = (Math.min(devicePixelRatio, max) * o.scale) / 100;
    setDpr(dpr);
    let frames = 0,
      start = performance.now();
    gl.shadowMap.enabled = o.shadows && o.quality !== 1;
    const update = () => {
      frames++;
      const now = performance.now();
      if (now - start > 2500) {
        if (o.quality === 0 && frames < 62 && dpr > 0.65) {
          dpr *= 0.81;
          setDpr(dpr);
        }
        frames = 0;
        start = now;
      }
    };
    scene.onAfterRender = update;
    return () => {
      scene.onAfterRender = () => {};
    };
  }, [o.scale, o.quality, o.shadows, r, camera, setDpr, gl, scene]);
  useFrame(() => {
    document.getElementById("loading")?.remove();
  });
  return r ? (
    <Course {...props} r={r} />
  ) : (
    <Studio key={props.garage ? "garage" : "home"} {...props} />
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      shadows="percentage"
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: T.ACESFilmicToneMapping,
      }}
      camera={{ near: 0.06, far: 870, fov: 36, position: [-5, 2, -5] }}
    >
      <Stage {...props} />
    </Canvas>
  );
}
