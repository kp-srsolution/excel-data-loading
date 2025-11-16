import React, { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function RealTimeChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setData(prevData => [
        ...prevData.slice(-50), // keep last 9 points
        { time: new Date().toLocaleTimeString(), value: Math.floor(Math.random() * 100) }
      ]);
    }, 500); // update every second
    return () => clearInterval(interval);
  }, []);

  return (
    <LineChart width={1000} height={300} data={data}>
      <XAxis dataKey="time" />
      <YAxis />
      <Tooltip />
      <CartesianGrid stroke="#eee" />
      <Line type="monotone"
        dataKey="value"
        stroke="#8884d8"
        strokeWidth={2}
        dot={false}
        isAnimationActive={false} />
    </LineChart>
  );
}
