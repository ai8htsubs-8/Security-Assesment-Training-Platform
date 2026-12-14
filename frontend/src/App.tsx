import React from 'react'
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom'
import { LocalLearnerProvider } from './contexts/LearnerContext'
import EmployeeDashboard from './components/EmployeeDashboard'
import TrainingSlide from './components/TrainingSlide'
import MyTrainings from './components/MyTrainings'
import Profile from './components/Profile'
import './App.css'

function App() {
  return (
    <LocalLearnerProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div className="App">
          <Routes>
            <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
            <Route path="/employee/training/:courseId/slide/:slideId" element={<TrainingSlide />} />
            <Route path="/employee/my-trainings" element={<MyTrainings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/employee/dashboard" replace />} />
          </Routes>
        </div>
      </Router>
    </LocalLearnerProvider>
  )
}

export default App
