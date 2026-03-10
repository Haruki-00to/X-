import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { DisplayMode, ColorMode, CrossSectionParams } from '../types';
import { getDraftAngleColors, getHeightmapColors } from '../utils/formingCheck';

interface MeshViewProps {
  geometry: THREE.BufferGeometry;
  displayMode: DisplayMode;
  colorMode: ColorMode;
  draftAngle: number;
  crossSection: CrossSectionParams;
  imageUrl: string | null;
}

const MeshView: React.FC<MeshViewProps> = ({ geometry, displayMode, colorMode, draftAngle, crossSection, imageUrl }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.LineSegments>(null);
  const { scene } = useThree();

  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (imageUrl && displayMode === 'texture') {
      const loader = new THREE.TextureLoader();
      loader.load(imageUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
      });
    }
  }, [imageUrl, displayMode]);

  // Apply vertex colors based on colorMode
  const coloredGeometry = useMemo(() => {
    const geo = geometry.clone();
    let colors: Float32Array | null = null;

    switch (colorMode) {
      case 'heightmap':
        colors = getHeightmapColors(geo);
        break;
      case 'draft-angle':
        colors = getDraftAngleColors(geo, draftAngle);
        break;
      case 'gradient': {
        const positions = geo.getAttribute('position');
        colors = new Float32Array(positions.count * 3);
        for (let i = 0; i < positions.count; i++) {
          const u = (positions.getX(i) + 0.5);
          const v = (positions.getY(i) + 0.5);
          colors[i * 3] = 0.3 + u * 0.5;
          colors[i * 3 + 1] = 0.4 + v * 0.3;
          colors[i * 3 + 2] = 0.6;
        }
        break;
      }
      case 'flat':
        // Skin-like color for mask
        colors = null;
        break;
    }

    if (colors) {
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    } else {
      geo.deleteAttribute('color');
    }

    return geo;
  }, [geometry, colorMode, draftAngle]);

  // Wireframe edges
  const wireGeometry = useMemo(() => {
    return new THREE.WireframeGeometry(geometry);
  }, [geometry]);

  // Cross-section clipping plane
  useEffect(() => {
    if (!meshRef.current) return;
    if (crossSection.enabled) {
      const normal = new THREE.Vector3(
        crossSection.axis === 'x' ? -1 : 0,
        crossSection.axis === 'y' ? -1 : 0,
        crossSection.axis === 'z' ? -1 : 0
      );
      const plane = new THREE.Plane(normal, crossSection.position);
      const mat = meshRef.current.material as THREE.Material;
      mat.clippingPlanes = [plane];
      mat.clipShadows = true;
      if (wireRef.current) {
        const wMat = wireRef.current.material as THREE.Material;
        wMat.clippingPlanes = [plane];
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          const m = obj.material as THREE.Material;
          if (m) m.clippingPlanes = [plane];
        }
      });
    } else {
      const mat = meshRef.current.material as THREE.Material;
      mat.clippingPlanes = [];
      if (wireRef.current) {
        const wMat = wireRef.current.material as THREE.Material;
        wMat.clippingPlanes = [];
      }
    }
  }, [crossSection, scene]);

  const material = useMemo(() => {
    if (displayMode === 'texture' && texture) {
      return new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide });
    }

    const useVertexColors = colorMode !== 'flat';
    if (displayMode === 'wireframe') {
      return new THREE.MeshBasicMaterial({ color: '#2563eb', wireframe: true });
    }

    return new THREE.MeshStandardMaterial({
      color: colorMode === 'flat' ? '#e8c4a0' : '#ffffff',
      vertexColors: useVertexColors,
      side: THREE.DoubleSide,
      flatShading: false,
      metalness: 0.1,
      roughness: 0.7,
    });
  }, [displayMode, colorMode, texture]);

  const showSolid = displayMode !== 'wireframe';
  const showWire = displayMode === 'wireframe' || displayMode === 'solid+wire';

  return (
    <group>
      {showSolid && (
        <mesh ref={meshRef} geometry={coloredGeometry} material={material} />
      )}
      {showWire && (
        <lineSegments ref={wireRef} geometry={wireGeometry}>
          <lineBasicMaterial color="#334155" opacity={0.3} transparent />
        </lineSegments>
      )}
    </group>
  );
};

interface Viewer3DProps {
  geometry: THREE.BufferGeometry;
  displayMode: DisplayMode;
  colorMode: ColorMode;
  draftAngle: number;
  crossSection: CrossSectionParams;
  imageUrl: string | null;
}

export const Viewer3D: React.FC<Viewer3DProps> = (props) => {
  return (
    <div style={{
      width: '100%',
      height: '400px',
      borderRadius: '8px',
      overflow: 'hidden',
      border: '1px solid #e2e8f0',
      backgroundColor: '#1e293b',
    }}>
      <Canvas
        camera={{ position: [0, -0.5, 0.8], fov: 45 }}
        gl={{ localClippingEnabled: true }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[2, 2, 5]} intensity={1} />
        <directionalLight position={[-2, -1, 3]} intensity={0.3} />
        <MeshView {...props} />
        <OrbitControls enableDamping dampingFactor={0.1} />
        <gridHelper args={[2, 20, '#475569', '#334155']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.01]} />
      </Canvas>
    </div>
  );
};
