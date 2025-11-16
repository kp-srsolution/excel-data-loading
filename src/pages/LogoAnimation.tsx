import React, { useEffect, useRef } from "react";

const LogoAnimation = () => {
  const svgRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (svgRef.current) {
        svgRef.current.classList.add("active");
      }
    }, 100); // small delay to trigger transition
    return () => clearTimeout(timer);
  }, []);

  return (
    // <svg
    //   ref={svgRef}
    //   xmlns="http://www.w3.org/2000/svg"
    //   xmlnsXlink="http://www.w3.org/1999/xlink"
    //   width="142"
    //   height="144"
    //   viewBox="0 0 142 144"
    // >
    //   <defs>
    //     <linearGradient
    //       id="linear-gradient"
    //       y1="0.5"
    //       x2="1"
    //       y2="0.5"
    //       gradientUnits="objectBoundingBox"
    //     >
    //       <stop offset="0" stopColor="#b7894d" />
    //       <stop offset="1" stopColor="#faf4a6" />
    //     </linearGradient>
    //   </defs>
    //   <g transform="translate(-2.4 137.752)">
    //     <rect
    //       width="142"
    //       height="144"
    //       transform="translate(2.4 -137.752)"
    //       fill="#434a52"
    //       className="svg-elem-bg"
    //     />
    //     <g transform="translate(1.801 5.248)">
    //       <path
    //         d="M44.5-118.9c-14.2,8.3-24.6,14.179-26.624,15.348C14.757-102.538,16.1-93,16-70.4c0,29.9,0,30.1,2.2,32.1,1.3,1.1,9.1,5.8,17.3,10.6C43.8-23,54.8-16.7,60-13.6S68.9-8.21,71.9-8s44.2-23.5,52.4-29.2a7.246,7.246,0,0,0,2.7-1.9c.9-1.192,0-31.3,0-31.3,0-29.4-.1-31.4-1.9-33-2.9-2.7-48.159-30.923-53.1-30.6S58.8-127.2,44.5-118.9Z"
    //         fill="url(#linear-gradient)"
    //         className="svg-elem-1"
    //       />
    //     </g>
    //     <path
    //       d="M53.7-107.4,48-103.9l.2,20.5.3,20.5,6.6,3.6,6.5,3.6,10.3-5.8C84.7-68.7,86.3-70,85.5-72.3c-1.2-3-1.4-2.9-19.5,7.6l-4.4,2.6-3.8-2.1L54-66.4v-34.1l4.8-3c3-1.9,4.7-3.7,4.7-5C63.5-111.6,60.1-111.3,53.7-107.4Z"
    //       transform="translate(0.786 5.001)"
    //       fill="#323440"
    //       className="svg-elem-2"
    //     />
    //     <path
    //       d="M70.5-104.6c-8,4.6-11.1,6.9-11.3,8.5-.6,4.1,2.6,3.4,13.3-2.9l10.4-6.2,4.1,2.3c3.2,1.8,4,2.8,4,5.1V-95l-4.1-2-4.1-2.1-9.1,5.2C58-85,59-86.1,59-76.9c0,7.8,0,7.9,2.5,7.9,2.4,0,2.5-.2,2.5-6.4v-6.4l9.6-5.5,9.6-5.5,5,2.9c7.2,4.3,8.2,3.8,8.6-4.3.2-3.7-.2-7.6-.7-8.7-1.1-2-11.3-8.2-13.3-8C82.1-110.9,76.6-108,70.5-104.6Z"
    //       transform="translate(0.786 5.001)"
    //       fill="#323440"
    //       className="svg-elem-3"
    //     />
    //     <path
    //       d="M75.8-82.8c-4.5,2.4-5.8,3.6-5.8,5.4,0,3.2,2.5,3.1,8.3-.2l4.6-2.5,4,2.1L91-76v34.8l-2.8,1.1a24.357,24.357,0,0,0-5.7,3.6c-2.8,2.2-2.9,2.5-1.3,4.1,1.5,1.5,2,1.4,7.5-1.6a40.671,40.671,0,0,0,7.1-4.8c1.5-2,1.7-36.4.2-39.3C94.8-80.2,85.3-86,83-86,82.2-86,78.9-84.5,75.8-82.8Z"
    //       transform="translate(0.786 5.001)"
    //       fill="#323440"
    //       className="svg-elem-4"
    //     />
    //     <path
    //       d="M80.5-59.8a43.666,43.666,0,0,0-.7,6.8l-.3,5.4-8.3,4.8c-4.6,2.6-9,4.8-9.7,4.8a13.3,13.3,0,0,1-4.4-1.8C54.8-41,54-42.2,54-44.3c0-3.1.6-3.3,3.4-1.2A7.915,7.915,0,0,0,61.3-44C64.1-44,75-50.9,75-52.6c0-2.8-3.3-2.8-8.5,0l-5.1,2.8-5.3-3.1c-7-4.2-8.1-3.3-8.1,6.4,0,8.2.4,8.8,9.3,13.5l4.5,2.4,12.1-7.3,12.2-7.2-.3-7.7c-.3-7.1-.5-7.7-2.6-8A2.568,2.568,0,0,0,80.5-59.8Z"
    //       transform="translate(0.786 5.001)"
    //       fill="#323440"
    //       className="svg-elem-5"
    //     />
    //   </g>
    // </svg>
    <>
    <img src="/logo2.png" alt="Logo" className="navbar-logo fade-image" style={{
              height: "175px",
              width: "auto",
              marginBottom: "20px"
            }} />
    </>
  );
};

export default LogoAnimation;
