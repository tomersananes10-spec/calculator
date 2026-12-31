import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Login }           from './pages/Login'
import { KnowledgeHubPage } from './modules/knowledge-hub/KnowledgeHubPage'
import { Calculator }      from './pages/Calculator'
import { BriefGenerator }  from './pages/BriefGenerator'
import { Admin }           from './pages/Admin'
import { Profile }         from './pages/Profile'
import { AuthCallback }    from './pages/AuthCallback'
import { Roved5Page }      from './pages/Roved5Page'
import { ApprovalsPage }   from './pages/ApprovalsPage'
import { TenderListPage }  from './pages/TenderListPage'
import { TenderWizardPage } from './pages/TenderWizardPage'
import { TenderDetailPage } from './pages/TenderDetailPage'
import { VendorPortalPage } from './pages/VendorPortalPage'
import { TendersDashboardPage } from './pages/TendersDashboardPage'
import { SuppliersPage }   from './pages/SuppliersPage'
import { ExpertisePage }   from './pages/ExpertisePage'
import { ImplPlanPage }    from './pages/ImplPlanPage'
import { EligibilityDashboard } from './modules/eligibility/pages/EligibilityDashboard'
import { NewCheck }        from './modules/eligibility/pages/NewCheck'
import { CheckDetail }     from './modules/eligibility/pages/CheckDetail'
import { CheckHistory }    from './modules/eligibility/pages/CheckHistory'
import RecruitApp          from './modules/recruit/RecruitApp'
import { ProjectsPage }    from './pages/ProjectsPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { TestPage }        from './pages/TestPage'
import { ApprovalPage }    from './pages/ApprovalPage'
import { PublicRoved5Page } from './pages/PublicRoved5Page'
import { ProtectedRoute }  from './components/ProtectedRoute'
import { AppLayout }       from './components/AppLayout'

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"          element={<Login />} />
        <Route path="/auth/callback"  element={<AuthCallback />} />
        <Route path="/approve/:requestId" element={<ApprovalPage />} />
        <Route path="/share/layer5"   element={<PublicRoved5Page />} />
        <Route path="/"               element={<Protected><KnowledgeHubPage /></Protected>} />
        <Route path="/knowledge-hub"  element={<Navigate to="/" replace />} />
        <Route path="/briefs"         element={<Protected><BriefGenerator /></Protected>} />
        <Route path="/calculator"     element={<Protected><Calculator /></Protected>} />
        <Route path="/aiml-calculator" element={<Navigate to="/calculator?mode=ai" replace />} />
        <Route path="/brief-generator" element={<Protected><BriefGenerator /></Protected>} />
        <Route path="/layer5"         element={<Protected><Roved5Page /></Protected>} />
        <Route path="/tenders"        element={<Protected><TenderListPage /></Protected>} />
        <Route path="/tenders/dashboard" element={<Protected><TendersDashboardPage /></Protected>} />
        <Route path="/tenders/new"    element={<Protected><TenderWizardPage /></Protected>} />
        <Route path="/tenders/:id"    element={<Protected><TenderDetailPage /></Protected>} />
        <Route path="/vendor-portal"  element={<Protected><VendorPortalPage /></Protected>} />
        <Route path="/approvals"      element={<Navigate to="/tenders" replace />} />
        <Route path="/approvals-old"  element={<Protected><ApprovalsPage /></Protected>} />
        <Route path="/suppliers"      element={<Protected><SuppliersPage /></Protected>} />
        <Route path="/expertise"      element={<Protected><ExpertisePage /></Protected>} />
        <Route path="/implementation-plan" element={<Protected><ImplPlanPage /></Protected>} />
        <Route path="/eligibility"    element={<Protected><EligibilityDashboard /></Protected>} />
        <Route path="/eligibility/check/new" element={<Protected><NewCheck /></Protected>} />
        <Route path="/eligibility/check/:id" element={<Protected><CheckDetail /></Protected>} />
        <Route path="/eligibility/history" element={<Protected><CheckHistory /></Protected>} />
        <Route path="/recruit/*"      element={<RecruitApp />} />
        <Route path="/projects"       element={<Protected><ProjectsPage /></Protected>} />
        <Route path="/projects/:id"   element={<Protected><ProjectDetailPage /></Protected>} />
        <Route path="/profile"        element={<Protected><Profile /></Protected>} />
        <Route path="/admin"          element={<Protected><Admin /></Protected>} />
        <Route path="/test"           element={<Protected><TestPage /></Protected>} />
        <Route path="*"               element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
