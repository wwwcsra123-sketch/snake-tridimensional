/**
 * Scene lighting setup.
 * Memoized because lights never change — prevents unnecessary re-renders.
 */
import React from 'react';

const Lights = React.memo(function Lights() {
  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[12, 18, 12]} intensity={1} color="#ffffff" />
      <directionalLight position={[-10, -6, -12]} intensity={0.3} color="#4466ff" />
      <pointLight position={[0, 0, 0]} intensity={0.4} color="#00ff88" distance={18} />
    </>
  );
});

export default Lights;
