import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, Sparkles } from 'lucide-react';

interface BabyIllustration3DProps {
  week: number;
  sizeComparison: string;
}

export const BabyIllustration3D: React.FC<BabyIllustration3DProps> = ({
  week,
  sizeComparison,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<'3d' | 'illustration'>('3d');
  const [webglError, setWebglError] = useState(false);

  // Normalized scale factor from week 1 to week 40
  const scaleFactor = 0.42 + (Math.min(40, Math.max(1, week)) / 40) * 0.58;

  useEffect(() => {
    if (mode !== '3d' || !mountRef.current) return;

    const container = mountRef.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      setMode('illustration');
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 240;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 4.2);

    const ambientLight = new THREE.AmbientLight(0xfff5ec, 1.3);
    scene.add(ambientLight);

    const warmLight = new THREE.DirectionalLight(0xffe0d3, 1.2);
    warmLight.position.set(3, 4, 4);
    scene.add(warmLight);

    const softRim = new THREE.DirectionalLight(0xa7c6cf, 0.8);
    softRim.position.set(-3, -2, 2);
    scene.add(softRim);

    const group = new THREE.Group();

    // Translucent amniotic halo
    const haloGeo = new THREE.SphereGeometry(1.35, 32, 32);
    const haloMat = new THREE.MeshPhysicalMaterial({
      color: 0xddece3,
      transparent: true,
      opacity: 0.28,
      roughness: 0.2,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    group.add(halo);

    // Stylized educational baby silhouette scaled by week
    const babyGroup = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xe9b8a9,
      roughness: 0.45,
      metalness: 0.05,
    });

    if (week <= 5) {
      // Early blastocyst / embryo representation
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), skinMat);
      babyGroup.add(seed);
    } else {
      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), skinMat);
      head.position.set(0, 0.46, 0.08);
      babyGroup.add(head);

      // Torso (curled)
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.46, 12, 20), skinMat);
      torso.position.set(0, -0.1, -0.05);
      torso.rotation.x = 0.25;
      babyGroup.add(torso);

      if (week >= 8) {
        // Gentle limb buds / curled limbs
        const armGeo = new THREE.CapsuleGeometry(0.09, 0.26, 8, 12);
        const leftArm = new THREE.Mesh(armGeo, skinMat);
        leftArm.position.set(-0.34, 0.04, 0.16);
        leftArm.rotation.z = 0.5;
        leftArm.rotation.x = -0.4;
        babyGroup.add(leftArm);

        const rightArm = new THREE.Mesh(armGeo, skinMat);
        rightArm.position.set(0.34, 0.04, 0.16);
        rightArm.rotation.z = -0.5;
        rightArm.rotation.x = -0.4;
        babyGroup.add(rightArm);

        const legGeo = new THREE.CapsuleGeometry(0.1, 0.3, 8, 12);
        const leftLeg = new THREE.Mesh(legGeo, skinMat);
        leftLeg.position.set(-0.2, -0.5, 0.14);
        leftLeg.rotation.x = -0.6;
        babyGroup.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeo, skinMat);
        rightLeg.position.set(0.2, -0.5, 0.14);
        rightLeg.rotation.x = -0.6;
        babyGroup.add(rightLeg);
      }
    }

    babyGroup.scale.setScalar(scaleFactor);
    group.add(babyGroup);
    scene.add(group);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      group.rotation.y += 0.006;
      babyGroup.position.y = Math.sin(Date.now() * 0.0018) * 0.04;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [mode, week, scaleFactor]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-deep-sage/70">
          Week {week} • {sizeComparison}
        </span>
        {!webglError && (
          <div className="inline-flex rounded-xl bg-warm-cream/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('3d')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                mode === '3d' ? 'bg-white text-deep-sage shadow-sm' : 'text-deep-sage/70'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D View
            </button>
            <button
              type="button"
              onClick={() => setMode('illustration')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                mode === 'illustration' ? 'bg-white text-deep-sage shadow-sm' : 'text-deep-sage/70'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              2D Art
            </button>
          </div>
        )}
      </div>

      <div className="relative flex h-60 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-warm-cream/70 via-white to-soft-sage/50 border border-deep-sage/10">
        {mode === '3d' ? (
          <div ref={mountRef} className="h-full w-full" aria-label={`3D educational illustration for week ${week}`} />
        ) : (
          <svg
            viewBox="0 0 220 220"
            className="h-48 w-48"
            role="img"
            aria-label={`Educational illustration for pregnancy week ${week}`}
          >
            <circle cx="110" cy="110" r="90" fill="#DDECE3" fillOpacity="0.45" />
            <circle cx="110" cy="110" r={45 * scaleFactor + 24} fill="#F6EAD7" />
            <g transform={`translate(110, 110) scale(${scaleFactor}) translate(-110, -110)`}>
              <circle cx="110" cy="78" r="28" fill="#E9B8A9" />
              <ellipse cx="110" cy="128" rx="26" ry="34" fill="#E9B8A9" />
              {week >= 8 && (
                <>
                  <circle cx="88" cy="118" r="10" fill="#E9B8A9" />
                  <circle cx="132" cy="118" r="10" fill="#E9B8A9" />
                  <circle cx="96" cy="158" r="11" fill="#E9B8A9" />
                  <circle cx="124" cy="158" r="11" fill="#E9B8A9" />
                </>
              )}
              <circle cx="101" cy="75" r="2.5" fill="#435E59" />
              <circle cx="119" cy="75" r="2.5" fill="#435E59" />
              <path
                d="M104 84 Q110 89 116 84"
                stroke="#435E59"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </svg>
        )}
      </div>

      <p className="text-[11px] text-deep-sage/65 text-center">
        Educational representation only — not an exact image of an individual unborn baby.
      </p>
    </div>
  );
};
