import React from "react";
import { motion, Variants } from "motion/react";

const draw: Variants = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: (i: number) => {
        const delay = i * 0.5
        return {
            pathLength: 1,
            opacity: 1,
            transition: {
                pathLength: { delay, type: "spring", duration: 1.5, bounce: 0 },
                opacity: { delay, duration: 0.01 },
            },
        }
    },
}

export default function PathDrawingSVG() {
  return (
    <div style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: "100vw",
        minHeight: "100vh",
        height: "auto",
        paddingTop: "50px"
    }}>
    <motion.svg
      width="1536"
      height="1024"
      viewBox="0 0 1536 1024"
      initial="hidden"
      animate="visible"
      style={{ maxWidth: "80vw" }}
    >
      {/* Example for one path */}
      <motion.path
        d="M336.5-655.2c-14.7,8.5-34.7,21.3-37.2,23.9l-2.3,2.2v49c0,35.1.3,49.7,1.2,51.6,1.9,4.2,45.9,31.5,50.8,31.5,2.5,0,7.8-2.9,31.4-17.3,6-3.7,11.2-6.7,11.7-6.7s.9,9.6.9,21.3c0,19.1-.2,21.6-1.7,22.9-1,.9-7.6,5.1-14.8,9.4-7.1,4.2-15.5,9.4-18.6,11.5-8.9,6-8.9,6-24-2.2C314.8-468.3,315-468.2,315-474c0-5.9-1.2-6.2,16.8,3.7,7.5,4.1,14.6,7.3,16.1,7.3,1.6,0,6.5-2.2,11.2-5.1,4.6-2.8,11.4-6.6,15-8.4,11.7-5.9,14.9-12.7,9-18.6-3.8-3.7-8.4-3.9-13.2-.4-6.3,4.7-19.7,11.5-22.6,11.5-1.8,0-9.1-3.5-19.1-9-17-9.5-19.8-10.3-25.3-7.4-5,2.5-5.9,6.3-5.9,24.9,0,16.1.1,16.7,2.4,19a28.852,28.852,0,0,0,6.3,4.3c2.1,1.1,11.9,6.6,21.8,12.1,11.1,6.3,19,10.1,20.8,10.1,1.9,0,7-2.7,15-7.9,6.7-4.3,19.4-12.2,28.2-17.5s16.8-10.6,17.8-11.8c1.5-1.8,1.7-5,1.7-34.3,0-31.6,0-32.3-2.2-35-2.3-2.9-9-6.4-12.3-6.5-1.1,0-10.6,4.9-21,11-19.5,11.3-22.8,12.6-29.7,11.7-4.3-.6-16.5-7.5-25.3-14.4L315-539v-38.8c0-36.5.1-38.9,1.9-41.9,2.2-3.6,11.7-10.2,26.9-18.8,5.7-3.2,10.8-6.8,11.4-7.9a16.921,16.921,0,0,0,1.2-5.9c.1-3.1-.5-4.4-2.7-6.3-1.6-1.3-3.8-2.4-5-2.4S342-658.4,336.5-655.2Z"
        stroke="#000"
        strokeWidth={2}
        fill="trasparent"
        variants={draw}
        custom={1}
        style={{
          strokeLinecap: "round",
          strokeLinejoin: "round",
        }}
      />

      {/* Add other <motion.path> items here the same way */}
    </motion.svg>
    </div>
  );
}