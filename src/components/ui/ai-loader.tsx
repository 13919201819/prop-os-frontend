import React, { useState } from "react";

export const Component: React.FC = () => {
  const [count, setCount] = useState(0);

  return (
    <div>
      <div className="loader-wrapper">
        <span className="loader-letter">L</span>
        <span className="loader-letter">o</span>
        <span className="loader-letter">a</span>
        <span className="loader-letter">d</span>
        <span className="loader-letter">i</span>
        <span className="loader-letter">n</span>
        <span className="loader-letter">g</span>

        <div className="loader"></div>
      </div>
    </div>
  );
};

export default Component;
