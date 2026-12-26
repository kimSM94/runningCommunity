import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import RunMatch from './pages/RunMatch';
import AdminMatch from './pages/AdminMatch';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<RunMatch />} />
        <Route path="/match" element={<RunMatch />} />
        <Route path="/admin/match" element={<AdminMatch />} />
        
        {/* 기존 부가 페이지 및 알 수 없는 모든 경로는 홈으로 리다이렉트 */}
        <Route path="*" element={<Navigate replace to="/" />} />
      </Routes>
    </Router>
  );
}