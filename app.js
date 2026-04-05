// Storage keys
const STUDENTS_KEY = 'students_data';
const COURSES_KEY = 'courses_data';
const AUTH_KEY = 'auth_user';
const ANNOUNCEMENTS_KEY = 'announcements_data';
const ASSIGNMENTS_KEY = 'assignments_data';
const ENQUIRIES_KEY = 'enquiries_data';
const SUBMISSIONS_KEY = 'submissions_data';
const DATESHEET_KEY = 'datesheet_data';
const CHANNEL_NAME = 'studentz_channel';
var _bc = null;
var _updateDebounce = {}; // Debounce timers for real-time updates
var _lastUpdate = {}; // Track last update timestamps
try{ if(typeof BroadcastChannel !== 'undefined') _bc = new BroadcastChannel(CHANNEL_NAME); }catch(e){ _bc = null; }
const DEFAULT_STUDENTS = [{id:'1',name:'Emma Wilson',roll:'R2025001',email:'emma@test.com',courses:['1','2'],grades:{'1':'A','2':'B+'}},{id:'2',name:'Rahul Kumar',roll:'R2025002',email:'rahul@test.com',courses:['2'],grades:{'2':'A'}}];
const DEFAULT_COURSES = [{id:'1',code:'CS101',name:'Data Structures',instructor:'Dr. Smith',credits:4},{id:'2',code:'CS102',name:'Algorithms',instructor:'Prof. Johnson',credits:4},{id:'3',code:'MA101',name:'Calculus',instructor:'Dr. Brown',credits:3}];

// Init data
function initData(){
  if(!localStorage.getItem(STUDENTS_KEY)) localStorage.setItem(STUDENTS_KEY, JSON.stringify(DEFAULT_STUDENTS));
  if(!localStorage.getItem(COURSES_KEY)) localStorage.setItem(COURSES_KEY, JSON.stringify(DEFAULT_COURSES));
  if(!localStorage.getItem(ANNOUNCEMENTS_KEY)){
    var defaultAnns = [{id:Date.now()+'',title:'Welcome',content:'Welcome to the Student Portal.',date:new Date().toISOString().slice(0,10)}];
    localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(defaultAnns));
  }
  if(!localStorage.getItem(ASSIGNMENTS_KEY)){
    var defaultAssignments = [];
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(defaultAssignments));
  }
  if(!localStorage.getItem(ENQUIRIES_KEY)){
    localStorage.setItem(ENQUIRIES_KEY, JSON.stringify([]));
  }
  if(!localStorage.getItem(SUBMISSIONS_KEY)){
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([]));
  }
}

// Debounce helper to prevent excessive updates
function debounceUpdate(key, fn, delay){
  if(_updateDebounce[key]) clearTimeout(_updateDebounce[key]);
  _updateDebounce[key] = setTimeout(fn, delay || 150);
}

function getEnquiries(){ return JSON.parse(localStorage.getItem(ENQUIRIES_KEY)||'[]'); }
function saveEnquiries(a){ localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(a)); try{ if(_bc) _bc.postMessage({type:'enquiries-updated',ts:Date.now()}); else localStorage.setItem('enquiries_update_ts', Date.now()); }catch(e){} }

if(_bc){
  _bc.onmessage = function(ev){ 
    try{ 
      if(ev && ev.data){ 
        if(ev.data.type === 'enquiries-updated'){ 
          debounceUpdate('enquiries', function(){
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAdminEnquiries(); }catch(e){}
            try{ loadStudentEnquiries(); }catch(e){}
          });
        } else if(ev.data.type === 'submissions-updated'){ 
          debounceUpdate('submissions', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAssignments(); }catch(e){}
            try{ loadAdminAssignments(); }catch(e){}
            try{ loadAdminSubmissions(); }catch(e){}
          });
        } else if(ev.data.type === 'assignments-updated'){ 
          debounceUpdate('assignments', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAdminAssignments(); }catch(e){}
            try{ loadAssignments(); }catch(e){}
          });
        } else if(ev.data.type === 'datesheet-updated'){ 
          debounceUpdate('datesheet', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadStudentDatesheet(); }catch(e){}
            try{ loadAdminDatesheet(); }catch(e){}
          });
        } else if(ev.data.type === 'courses-updated'){ 
          debounceUpdate('courses', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAdminCourses(); }catch(e){}
            try{ loadStudentCourses(); }catch(e){}
            try{ loadAvailableCoursesForEnroll(); }catch(e){}
          });
        } else if(ev.data.type === 'announcements-updated'){ 
          debounceUpdate('announcements', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAdminAnnouncements(); }catch(e){}
            try{ loadStudentAnnouncements(); }catch(e){}
          });
        } else if(ev.data.type === 'students-updated'){
          debounceUpdate('students', function(){
            try{ loadStudentDashboard(); }catch(e){}
            try{ loadAdminDashboard(); }catch(e){}
            try{ loadAssignments(); }catch(e){}
            try{ loadAdminStudents(); }catch(e){}
            // If viewing a student's details, refresh the modal
            if(window._currentViewingStudentId){
              try{ viewStudentDetails(window._currentViewingStudentId); }catch(e){}
            }
          });
        }
      }
    }catch(e){ console.error('BC error:', e); }
  };
}

// Fallback: Listen for localStorage changes from other tabs/windows
window.addEventListener('storage', function(e){
  try{
    if(e.key === STUDENTS_KEY || e.key === 'students_update_ts'){ 
      debounceUpdate('storage-students', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAssignments(); }catch(e2){}
        try{ loadAdminStudents(); }catch(e2){}
        // If viewing a student's details, refresh the modal
        if(window._currentViewingStudentId){
          try{ viewStudentDetails(window._currentViewingStudentId); }catch(e2){}
        }
      });
    }
    else if(e.key === SUBMISSIONS_KEY || e.key === 'submissions_update_ts'){ 
      debounceUpdate('storage-submissions', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAssignments(); }catch(e2){}
        try{ loadAdminAssignments(); }catch(e2){}
        try{ loadAdminSubmissions(); }catch(e2){}
      });
    }
    else if(e.key === ASSIGNMENTS_KEY || e.key === 'assignments_update_ts'){ 
      debounceUpdate('storage-assignments', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAdminAssignments(); }catch(e2){}
        try{ loadAssignments(); }catch(e2){}
      });
    }
    else if(e.key === ENQUIRIES_KEY || e.key === 'enquiries_update_ts'){ 
      debounceUpdate('storage-enquiries', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAdminEnquiries(); }catch(e2){}
        try{ loadStudentEnquiries(); }catch(e2){}
      });
    }
    else if(e.key === DATESHEET_KEY || e.key === 'datesheet_update_ts'){ 
      debounceUpdate('storage-datesheet', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadStudentDatesheet(); }catch(e2){}
        try{ loadAdminDatesheet(); }catch(e2){}
      });
    }
    else if(e.key === COURSES_KEY || e.key === 'courses_update_ts'){ 
      debounceUpdate('storage-courses', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAdminCourses(); }catch(e2){}
        try{ loadStudentCourses(); }catch(e2){}
        try{ loadAvailableCoursesForEnroll(); }catch(e2){}
      });
    }
    else if(e.key === ANNOUNCEMENTS_KEY || e.key === 'announcements_update_ts'){ 
      debounceUpdate('storage-announcements', function(){
        try{ loadStudentDashboard(); }catch(e2){}
        try{ loadAdminDashboard(); }catch(e2){}
        try{ loadAdminAnnouncements(); }catch(e2){}
        try{ loadStudentAnnouncements(); }catch(e2){}
      });
    }
  }catch(err){ console.error('Storage listener error:', err); }
});

function getSubmissions(){ return JSON.parse(localStorage.getItem(SUBMISSIONS_KEY)||'[]'); }
function saveSubmissions(a){ localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(a)); try{ if(_bc) _bc.postMessage({type:'submissions-updated',ts:Date.now()}); else localStorage.setItem('submissions_update_ts', Date.now()); }catch(e){} }

function getAnnouncements(){ return JSON.parse(localStorage.getItem(ANNOUNCEMENTS_KEY)||'[]'); }
function saveAnnouncements(a){ localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(a)); try{ if(_bc) _bc.postMessage({type:'announcements-updated',ts:Date.now()}); else localStorage.setItem('announcements_update_ts', Date.now()); }catch(e){} }

function getAssignments(){ return JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY)||'[]'); }
function saveAssignments(a){ localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(a)); try{ if(_bc) _bc.postMessage({type:'assignments-updated',ts:Date.now()}); else localStorage.setItem('assignments_update_ts', Date.now()); }catch(e){} }

function getStudents(){ return JSON.parse(localStorage.getItem(STUDENTS_KEY)||'[]'); }
function saveStudents(s){ 
  s.forEach(st=> st.lastSaved = new Date().toISOString()); 
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(s)); 
  try{ if(_bc) _bc.postMessage({type:'students-updated',ts:Date.now()}); else localStorage.setItem('students_update_ts', Date.now()); }catch(e){} 
}
function getCourses(){ return JSON.parse(localStorage.getItem(COURSES_KEY)||'[]'); }
function saveCourses(c){ localStorage.setItem(COURSES_KEY, JSON.stringify(c)); try{ if(_bc) _bc.postMessage({type:'courses-updated',ts:Date.now()}); else localStorage.setItem('courses_update_ts', Date.now()); }catch(e){} }
function getAuth(){ return JSON.parse(localStorage.getItem(AUTH_KEY)||'null'); }
function setAuth(u){ if(u) localStorage.setItem(AUTH_KEY, JSON.stringify(u)); else localStorage.removeItem(AUTH_KEY); }
function getDatesheet(){ return JSON.parse(localStorage.getItem(DATESHEET_KEY)||'[]'); }
function saveDatesheet(d){ localStorage.setItem(DATESHEET_KEY, JSON.stringify(d)); try{ if(_bc) _bc.postMessage({type:'datesheet-updated',ts:Date.now()}); else localStorage.setItem('datesheet_update_ts', Date.now()); }catch(e){} }

// UI helpers
var _modalTimeout = null;
function showPage(page){ 
  document.querySelectorAll('main section').forEach(s=> s.classList.add('hidden')); 
  var el=document.getElementById('page-'+page); 
  if(el){ 
    el.classList.remove('hidden');
    el.classList.add('fade-in');
    setTimeout(function(){ el.classList.remove('fade-in'); }, 400);
  } 
  updatePageTitle(page); 
}
function updatePageTitle(page){
  var titles={sdash:'Student Dashboard',sprofile:'Student Profile',announcements:'Announcements',enquiry:'Student Enquiry',assignments:'Assignments',datesheet:'Datesheet',adash:'Admin Dashboard',aannouncements:'Announcements',astudents:'Manage Students',acourses:'Manage Courses',adatesheet:'Manage Datesheet'};
    var title = titles[page] || 'Dashboard';
  var p = document.getElementById('pageTitle'); if(p) p.textContent = title;
  var a = document.getElementById('adminTitle'); if(a && page.startsWith('a')) a.textContent = title;
  document.querySelectorAll('.nav-item').forEach(n=> n.classList.remove('active'));
  var active=document.querySelector('[data-page="'+page+'"]'); if(active) active.classList.add('active');
}
function openModal(id){ 
  if(_modalTimeout) clearTimeout(_modalTimeout);
  var m = document.getElementById(id);
  if(!m) return;
  m.classList.add('active'); 
}
function closeModal(id){ 
  if(_modalTimeout) clearTimeout(_modalTimeout);
  var m = document.getElementById(id);
  if(!m) return;
  m.classList.remove('active');
}

// show/hide guest enquiry input fields depending on auth
function updateEnquiryFormVisibility(){
  var gf = document.getElementById('enquiryGuestFields');
  if(!gf) return;
  var auth = getAuth();
  if(auth && auth.role === 'student') gf.style.display = 'none';
  else gf.style.display = 'block';
}

// Modal outside click handler - close on background click
document.addEventListener('click', function(e){
  if(e.target.classList.contains('modal')){
    e.target.classList.remove('active');
  }
});

// Close modals on Escape key
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    document.querySelectorAll('.modal.active').forEach(m=> m.classList.remove('active'));
  }
});

// Auth
function handleAuth(e){
  e.preventDefault();
  var isRegister = document.getElementById('authForm').dataset.mode === 'register';
  var email = document.getElementById('email').value.trim();
  var password = document.getElementById('password').value.trim();
  if(!email || !password){ showToast('Please fill all fields', 'error'); return; }

  var role = document.querySelector('.role-btn.active').dataset.role;

  if(role === 'admin'){
    if(email === 'admin@demo' && password === 'admin'){
      setAuth({id:'admin',name:'Admin',email:email,role:'admin'});
      showAdmin();
    } else {
      showToast('Invalid admin credentials. Use admin@demo / admin', 'error');
    }
    return;
  }
  var students = getStudents();
  if(isRegister){
    var name = document.getElementById('name').value.trim();
    var roll = document.getElementById('roll').value.trim();
    if(!name || !roll){ showToast('Please fill all fields', 'error'); return; }
    if(students.find(s=> s.email === email)){ showToast('Email already registered', 'error'); return; }
    var newStudent = {id:Date.now()+'',name:name,roll:roll,email:email,password:password,courses:[],grades:{}};
    students.push(newStudent);
    saveStudents(students);
    setAuth({id:newStudent.id,name:newStudent.name,roll:newStudent.roll,email:newStudent.email,role:'student'});
    showStudent();
  } else {
    var student = students.find(s=> s.email === email);
    if(student && student.password === password){
      setAuth({id:student.id,name:student.name,roll:student.roll,email:student.email,role:'student'});
      showStudent();
    } else if(student){
      showToast('Incorrect password', 'error');
    } else {
      showToast('Student not found. Please register first.', 'error');
    }
  }
}

function toggleAuthMode(){
  var isRegister = document.getElementById('authForm').dataset.mode === 'register';
  if(isRegister){
    document.getElementById('authForm').dataset.mode = 'login';
    document.getElementById('authTitle').textContent = 'Welcome Back';
    document.getElementById('authSubtitle').textContent = 'Login to access your dashboard';
    document.getElementById('nameDiv').classList.add('hidden');
    document.getElementById('rollDiv').classList.add('hidden');
    document.getElementById('authBtn').textContent = 'Login as Student';
    document.getElementById('toggleText').innerHTML = 'Don\'t have an account? <a href="#" id="toggleLink" style="color:var(--accent)">Register here</a>';
  } else {
    document.getElementById('authForm').dataset.mode = 'register';
    document.getElementById('authTitle').textContent = 'Create Account';
    document.getElementById('authSubtitle').textContent = 'Register to get started';
    document.getElementById('nameDiv').classList.remove('hidden');
    document.getElementById('rollDiv').classList.remove('hidden');
    document.getElementById('authBtn').textContent = 'Register';
    document.getElementById('toggleText').innerHTML = 'Already have an account? <a href="#" id="toggleLink" style="color:var(--accent)">Login here</a>';
  }
}

function showStudent(){
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('studentPage').classList.remove('hidden');
  var auth = getAuth();
  document.getElementById('studentName').textContent = auth.name;
  document.getElementById('studentAvatar').textContent = auth.name.charAt(0).toUpperCase();
  loadStudentDashboard();
  updateEnquiryFormVisibility();
  renderStudentAvatar();
  showPage('sdash');
}

function renderStudentAvatar(){
  var auth = getAuth();
  if(!auth) return;
  var student = getStudents().find(s=> s.id === auth.id);
  if(!student || !student.profilePicture || !student.profilePicture.data) return;
  var avatar = document.getElementById('studentAvatar');
  avatar.style.backgroundImage = 'url(' + student.profilePicture.data + ')';
  avatar.style.backgroundSize = 'cover';
  avatar.style.backgroundPosition = 'center';
  avatar.textContent = '';
}

function showAdmin(){
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('adminPage').classList.remove('hidden');
  loadAdminDashboard();
  showPage('adash');
}

function logout(){
  setAuth(null);
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('studentPage').classList.add('hidden');
  document.getElementById('adminPage').classList.add('hidden');
  document.getElementById('authForm').reset();
  updateEnquiryFormVisibility();
  document.getElementById('email').focus();
}

// Student pages
function loadStudentDashboard(){
  var auth = getAuth();
  if(!auth || auth.role !== 'student') return;
  var student = getStudents().find(s=> s.id === auth.id);
  var courses = getCourses();
  var enrolled = courses.filter(c=> student.courses.includes(c.id));
  document.getElementById('dashCourses').textContent = enrolled.length;
  
  // Calculate profile completion percentage
  var profileFields = ['name', 'roll', 'email', 'program', 'branch', 'year', 'section', 'phone', 'dob', 'fatherName', 'fatherPhone', 'motherName', 'motherPhone', 'address'];
  var filledFields = profileFields.filter(field => student[field] && student[field].toString().trim() !== '').length;
  var completionPercent = Math.round((filledFields / profileFields.length) * 100);
  document.getElementById('dashProfilePercent').textContent = completionPercent + '%';
  var progressBar = document.getElementById('dashProfileBar');
  progressBar.style.width = completionPercent + '%';
  if(completionPercent < 30) progressBar.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
  else if(completionPercent < 70) progressBar.style.background = 'linear-gradient(90deg, #f59e0b, #d97706)';
  else progressBar.style.background = 'linear-gradient(90deg, #10b981, #059669)';

  // Load assignments from storage and show pending ones
  var allAssignments = getAssignments();
  var studentAssignments = allAssignments.filter(a=> student.courses.includes(a.courseId));
  // Exclude assignments the student has already submitted when counting pending
  var submissions = getSubmissions();
  var studentSubmissionIds = (submissions.filter(s=> s.studentId === student.id).map(s=> s.assignmentId)) || [];
  var pendingAssignments = studentAssignments.filter(a=> a.status === 'Pending' && studentSubmissionIds.indexOf(a.id) === -1);
  
  // Calculate tasks due this week
  var today = new Date();
  var weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
  var weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6); // End of week (Saturday)
  weekEnd.setHours(23, 59, 59, 999);
  
  var tasksDueThisWeek = pendingAssignments.filter(a=> {
    if(!a.dueDate) return false;
    var dueDate = new Date(a.dueDate);
    return dueDate >= weekStart && dueDate <= weekEnd;
  }).length;
  
  // Map assignments to include course names
  var deadlines = pendingAssignments.map(a=>{
    var course = courses.find(c=> c.id === a.courseId);
    return {
      title: a.title,
      course: course ? course.name : 'Unknown Course',
      date: a.dueDate,
      priority: 'medium',
      dueDate: new Date(a.dueDate)
    };
  });
  
  // Sort by due date (earliest first)
  deadlines.sort((a,b)=> a.dueDate - b.dueDate);
  
  // If no assignments, use placeholder
  if(deadlines.length === 0){
    deadlines = [{title:'No pending assignments', course:'', priority:'low', date:''}];
  }

  var deadlinesList = document.getElementById('deadlinesList');
  deadlinesList.innerHTML = '';
  deadlines.forEach(d=> {
    var badge = '<span style="display:inline-block;padding:4px 8px;border-radius:4px;font-size:11px;font-weight:600;color:white;margin-left:auto;';
    if(d.priority === 'high') badge += 'background:#ff6b6b">HIGH';
    else if(d.priority === 'medium') badge += 'background:#fbbf24">MEDIUM';
    else badge += 'background:#60a5fa">LOW';
    badge += '</span>';
    
    deadlinesList.innerHTML += '<div style="display:flex;align-items:center;padding:14px;background:var(--soft);border-radius:10px">'+
      '<div style="flex:1">'+
        '<div style="font-weight:600;color:#0f172a">'+d.title+'</div>'+
        (d.course ? '<div style="font-size:13px;color:var(--muted);margin-top:4px">'+d.course+'</div>' : '')+
      '</div>'+
      (d.date ? '<div style="text-align:right;margin-right:12px;font-size:13px;color:var(--muted)">'+d.date+'</div>' : '')+
      badge+
    '</div>';
  });
  document.getElementById('dashDeadlines').textContent = tasksDueThisWeek;
  
  // Load recent updates
  loadStudentRecentUpdates();
}

function loadStudentRecentUpdates(){
  var auth = getAuth();
  if(!auth || auth.role !== 'student') return;
  var student = getStudents().find(s=> s.id === auth.id);
  var courses = getCourses();
  var assignments = getAssignments();
  var datesheet = getDatesheet();
  var submissions = getSubmissions();
  
  var updates = [];
  var now = new Date();
  
  // Add recently posted assignments for student's courses (with actual posted timestamp or use dueDate)
  var studentAssignments = assignments.filter(a=> student.courses.includes(a.courseId));
  studentAssignments.forEach(a=>{
    var course = courses.find(c=> c.id === a.courseId);
    updates.push({
      type: 'assignment',
      icon: '📝',
      title: 'New Assignment Posted',
      message: (course ? course.code : 'Course') + ': ' + a.title + ' - Due: ' + a.dueDate,
      timestamp: a.timestamp || a.dueDate || now.toISOString()
    });
  });
  
  // Add recent exam dates
  datesheet.forEach(d=>{
    var course = courses.find(c=> c.id === d.courseId);
    if(student.courses.includes(d.courseId)){
      updates.push({
        type: 'exam',
        icon: '📅',
        title: 'Exam Scheduled',
        message: (course ? course.code : 'Course') + ' exam on ' + d.date + ' at ' + d.time,
        timestamp: d.timestamp || d.date || now.toISOString()
      });
    }
  });
  
  // Add graded assignments
  submissions.filter(s=> s.studentId === auth.id && s.grade).forEach(s=>{
    var assignment = assignments.find(a=> a.id === s.assignmentId);
    updates.push({
      type: 'grade',
      icon: '✅',
      title: 'Grade Received',
      message: (assignment ? assignment.title : 'Assignment') + ' - Grade: ' + s.grade,
      timestamp: s.date || s.timestamp || now.toISOString()
    });
  });
  
  // Sort by timestamp (most recent first)
  updates.sort((a,b)=> {
    var dateA = new Date(a.timestamp || 0);
    var dateB = new Date(b.timestamp || 0);
    return dateB - dateA;
  });
  
  // Limit to last 5 most recent updates
  updates = updates.slice(0, 5);
  
  var container = document.getElementById('studentRecentUpdates');
  if(!container) return;
  
  if(updates.length === 0){
    container.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:13px">No recent updates</div>';
    return;
  }
  
  container.innerHTML = '';
  updates.forEach(u=>{
    var bgColor = u.type === 'exam' ? '#fef3c7' : u.type === 'grade' ? '#d1fae5' : '#dbeafe';
    var borderColor = u.type === 'exam' ? '#f59e0b' : u.type === 'grade' ? '#10b981' : '#3b82f6';
    
    // Format timestamp for display
    var tsDate = new Date(u.timestamp);
    var dateStr = '';
    var today = new Date();
    var yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if(tsDate.toDateString() === today.toDateString()){
      dateStr = 'Today ' + tsDate.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
    } else if(tsDate.toDateString() === yesterday.toDateString()){
      dateStr = 'Yesterday ' + tsDate.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
    } else {
      dateStr = tsDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ' ' + tsDate.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
    }
    
    container.innerHTML += '<div style="padding:12px;background:'+bgColor+';border-left:4px solid '+borderColor+';border-radius:6px">'+
      '<div style="display:flex;gap:8px;align-items:start">'+
        '<div style="font-size:18px">'+u.icon+'</div>'+
        '<div style="flex:1">'+
          '<div style="font-weight:600;color:#0f172a;font-size:13px">'+u.title+'</div>'+
          '<div style="font-size:12px;color:var(--muted);margin-top:2px">'+u.message+'</div>'+
          '<div style="font-size:11px;color:var(--muted);margin-top:4px">'+dateStr+'</div>'+
        '</div>'+
      '</div>'+
    '</div>';
  });
}

function loadStudentProfile(){
  var auth = getAuth();
  var student = getStudents().find(s=> s.id === auth.id);
  document.getElementById('pName').value = student.name;
  document.getElementById('pRoll').value = student.roll;
  document.getElementById('pEmail').value = student.email;
  document.getElementById('pProgram').value = student.program || '';
  document.getElementById('pBranch').value = student.branch || '';
  document.getElementById('pYear').value = student.year || '';
  document.getElementById('pSection').value = student.section || '';
  document.getElementById('pPhone').value = student.phone || '';
  document.getElementById('pDOB').value = student.dob || '';
  document.getElementById('pFatherName').value = student.fatherName || '';
  document.getElementById('pFatherPhone').value = student.fatherPhone || '';
  document.getElementById('pMotherName').value = student.motherName || '';
  document.getElementById('pMotherPhone').value = student.motherPhone || '';
  document.getElementById('pAddress').value = student.address || '';
}

// Student Datesheet
function loadStudentDatesheet(){
  var auth = getAuth();
  if(!auth || auth.role !== 'student') return;
  var student = getStudents().find(s=> s.id === auth.id);
  if(!student) return;
  var datesheet = getDatesheet();
  var courses = getCourses();
  
  // Filter datesheet entries for courses the student is enrolled in
  var studentDates = datesheet.filter(d=> student.courses.includes(d.courseId));
  
  var tbody = document.querySelector('#studentDatesheetTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  if(studentDates.length === 0){
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--muted)">No exam dates scheduled yet</td></tr>';
    return;
  }
  
  studentDates.forEach(d=>{
    var course = courses.find(c=> c.id === d.courseId);
    var courseCode = course ? course.code : 'N/A';
    var courseName = course ? course.name : 'Unknown Course';
    tbody.innerHTML += '<tr><td>'+escapeHtml(courseCode)+'</td><td>'+escapeHtml(courseName)+'</td><td>'+escapeHtml(d.date)+'</td><td>'+escapeHtml(d.time)+'</td></tr>';
  });
}

// Admin Datesheet
function loadAdminDatesheet(){
  var datesheet = getDatesheet();
  var courses = getCourses();
  
  // Populate course dropdown
  var courseSelect = document.getElementById('dsCourseSel');
  if(courseSelect){
    courseSelect.innerHTML = '<option value="">Choose a course...</option>';
    courses.forEach(c=>{
      courseSelect.innerHTML += '<option value="'+c.id+'">'+escapeHtml(c.code + ' - ' + c.name)+'</option>';
    });
  }
  
  // Display existing datesheet entries
  var tbody = document.querySelector('#datesheetManageTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  if(datesheet.length === 0){
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--muted)">No exam dates scheduled</td></tr>';
    return;
  }
  
  datesheet.forEach(d=>{
    var course = courses.find(c=> c.id === d.courseId);
    var courseName = course ? (course.code + ' - ' + course.name) : 'Unknown Course';
    tbody.innerHTML += '<tr><td>'+escapeHtml(courseName)+'</td><td>'+escapeHtml(d.date)+'</td><td>'+escapeHtml(d.time)+'</td><td><button class="btn btn-danger" style="padding:6px 10px;font-size:13px" onclick="deleteExamDate(\''+d.courseId+'\')">Delete</button></td></tr>';
  });
}

function deleteExamDate(courseId){
  if(!confirm('Delete this exam date?')) return;
  var datesheet = getDatesheet();
  datesheet = datesheet.filter(d=> d.courseId !== courseId);
  saveDatesheet(datesheet);
  loadAdminDatesheet();
  loadStudentDatesheet();
}

// Student Enquiries
function loadStudentEnquiries(){
  var auth = getAuth();
  var enquiries = [];
  if(auth && auth.id){
    enquiries = getEnquiries().filter(e=> e.studentId === auth.id).slice().reverse();
  } else {
    // show guest enquiries if not logged in (recent guests)
    enquiries = getEnquiries().filter(e=> (e.studentId||'').startsWith('guest-')).slice().reverse();
  }
  var container = document.getElementById('studentEnquiriesList');
  if(!container) return;
  container.innerHTML = '';
  if(enquiries.length === 0){
    container.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted)">No enquiries submitted yet</div>';
    return;
  }
  enquiries.forEach(q=>{
    var replyBlock = q.reply ? '<div style="margin-top:8px;padding:10px;border-radius:6px;background:#ecfccb;color:#064e3b"><strong>Reply:</strong> '+escapeHtml(q.reply)+'</div>' : '';
    var statusBadge = q.status === 'Answered' ? '<span style="background:#10b981;color:white;padding:4px 8px;border-radius:6px;font-weight:700">Answered</span>' : '<span style="background:#64748b;color:white;padding:4px 8px;border-radius:6px;font-weight:700">Pending</span>';
    container.innerHTML += '<div style="padding:12px;background:var(--soft);border-radius:10px">'+
      '<div style="display:flex;align-items:center;justify-content:space-between">'+
        '<div><div style="font-weight:700">'+escapeHtml(q.subject)+'</div><div style="font-size:13px;color:var(--muted)">'+q.date+'</div></div>'+
        '<div>'+statusBadge+'</div>'+
      '</div>'+
      '<div style="margin-top:8px;color:#0f172a">'+escapeHtml(q.message)+'</div>'+ replyBlock +
    '</div>';
  });
}

// Admin Enquiries
function loadAdminEnquiries(){
  var enquiries = getEnquiries().slice().reverse();
  var container = document.getElementById('adminEnquiriesList');
  if(!container) return;
  container.innerHTML = '';
  if(enquiries.length === 0){
    container.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted)">No enquiries yet</div>';
    return;
  }
  enquiries.forEach(q=>{
    var replyBlock = q.reply ? '<div style="margin-top:8px;padding:10px;border-radius:6px;background:#ecfccb;color:#064e3b"><strong>Reply:</strong> '+escapeHtml(q.reply)+'</div>' : '';
    var statusBadge = q.status === 'Answered' ? '<span style="background:#10b981;color:white;padding:4px 8px;border-radius:6px;font-weight:700">Answered</span>' : '<span style="background:#64748b;color:white;padding:4px 8px;border-radius:6px;font-weight:700">Pending</span>';
    var studentInfo = q.studentName ? '<div style="font-size:13px;color:var(--muted)">From: '+escapeHtml(q.studentName)+' ('+escapeHtml(q.studentEmail||'')+')</div>' : '';
    container.innerHTML += '<div style="padding:12px;background:var(--soft);border-radius:10px">'+
      '<div style="display:flex;align-items:center;justify-content:space-between">'+
        '<div><div style="font-weight:700">'+escapeHtml(q.subject)+'</div>'+studentInfo+'<div style="font-size:12px;color:var(--muted)">'+q.date+'</div></div>'+
        '<div style="display:flex;gap:8px">'+statusBadge+' <button class="btn" style="padding:6px 10px;font-size:13px" onclick="adminReplyEnquiry(\''+q.id+'\')">Reply</button> <button class="btn btn-danger" style="padding:6px 10px;font-size:13px" onclick="adminDeleteEnquiry(\''+q.id+'\')">Delete</button></div>'+
      '</div>'+
      '<div style="margin-top:8px;color:#0f172a">'+escapeHtml(q.message)+'</div>'+ replyBlock +
    '</div>';
  });
}

function adminReplyEnquiry(id){
  var enquiries = getEnquiries();
  var q = enquiries.find(x=> x.id === id);
  if(!q) return showToast('Enquiry not found', 'error');
  var reply = prompt('Enter your reply to the student:', q.reply || '');
  if(reply === null) return; // cancelled
  q.reply = reply.trim();
  q.status = q.reply ? 'Answered' : 'Pending';
  q.replyDate = q.reply ? (new Date().toISOString().slice(0,10)) : null;
  saveEnquiries(enquiries);
  loadAdminEnquiries();
  try{ if(_bc) _bc.postMessage({type:'enquiries-updated',ts:Date.now()}); }catch(e){}
}

function adminDeleteEnquiry(id){
  if(!confirm('Delete this enquiry?')) return;
  var enquiries = getEnquiries();
  enquiries = enquiries.filter(e=> e.id !== id);
  saveEnquiries(enquiries);
  loadAdminEnquiries();
}

// Load student's enrolled courses
function loadStudentCourses(){
  var auth = getAuth();
  var student = getStudents().find(s=> s.id === auth.id);
  var courses = getCourses();
  var enrolledCourses = courses.filter(c=> student.courses.includes(c.id));
  var tbody = document.querySelector('#studentCoursesTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  if(enrolledCourses.length === 0){
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--muted)">No courses enrolled</td></tr>';
    return;
  }
  enrolledCourses.forEach(c=>{
    var grade = student.grades[c.id] || '-';
    tbody.innerHTML += '<tr><td>'+c.code+'</td><td>'+c.name+'</td><td>'+c.instructor+'</td><td>'+c.credits+'</td><td>'+grade+'</td></tr>';
  });
}

// Load available courses for enrollment modal
function loadAvailableCoursesForEnroll(){
  var auth = getAuth();
  var student = getStudents().find(s=> s.id === auth.id);
  var courses = getCourses();
  var availableCourses = courses.filter(c=> !student.courses.includes(c.id));
  var tbody = document.querySelector('#availableCoursesForEnrollTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  if(availableCourses.length === 0){
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--muted)">All available courses already enrolled</td></tr>';
    return;
  }
  availableCourses.forEach(c=>{
    tbody.innerHTML += '<tr><td>'+c.code+'</td><td>'+c.name+'</td><td>'+c.instructor+'</td><td>'+c.credits+'</td><td><button class="btn" style="padding:6px 12px;font-size:13px" onclick="enrollInCourseFromModal(\''+c.id+'\')">Enroll</button></td></tr>';
  });
}

// Enroll student in course from modal
function enrollInCourseFromModal(courseId){
  var auth = getAuth();
  var students = getStudents();
  var student = students.find(s=> s.id === auth.id);
  if(!student || student.courses.includes(courseId)) return showToast('Already enrolled in this course', 'error');
  
  student.courses.push(courseId);
  if(!student.grades) student.grades = {};
  student.grades[courseId] = '-';
  saveStudents(students);
  showToast('Successfully enrolled in course!', 'success');
  loadAvailableCoursesForEnroll();
  loadStudentCourses();
}

function loadAssignments(){
  // Load assignments from storage for the current student's courses
  var auth = getAuth();
  var student = getStudents().find(s=> s.id === auth.id);
  if(!student) return;
  
  var allAssignments = getAssignments();
  var studentAssignments = allAssignments.filter(a=> student.courses.includes(a.courseId));
  var courses = getCourses();
  
  var tbody = document.querySelector('#assignmentsTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  if(studentAssignments.length === 0){
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--muted)">No assignments</td></tr>';
    return;
  }
  
  studentAssignments.forEach(a=>{
    var course = courses.find(c=> c.id === a.courseId);
    var courseName = course ? course.name : 'Unknown';
    var attachBtn = '';
    if(a.attachment && a.attachment.data){ attachBtn = ' <a class="btn" style="padding:6px 12px;font-size:13px" href="'+a.attachment.data+'" download="'+escapeHtml(a.attachment.name)+'">Download</a>'; }
    tbody.innerHTML += '<tr><td>'+courseName+'</td><td>'+a.title+'</td><td>'+a.dueDate+'</td><td><button class="btn" style="padding:6px 12px;font-size:13px" onclick="openAssignmentModal(\''+a.id+'\')">View & Submit</button>'+attachBtn+'</td></tr>';
  });
}

// Open student assignment modal to view and submit
function openAssignmentModal(assignmentId){
  var assignments = getAssignments();
  var a = assignments.find(x=> x.id === assignmentId);
  if(!a) return showToast('Assignment not found', 'error');
  var courses = getCourses();
  var course = courses.find(c=> c.id === a.courseId);
  document.getElementById('studentAssignmentModalTitle').textContent = a.title;
  document.getElementById('saTitle').textContent = a.title;
  document.getElementById('saCourse').textContent = course ? (course.code+' - '+course.name) : 'Unknown course';
  document.getElementById('saDue').textContent = 'Due: ' + (a.dueDate || '');
  var att = document.getElementById('saAttachment');
  att.innerHTML = '';
  if(a.attachment && a.attachment.data){ att.innerHTML = 'Attachment: <a href="'+a.attachment.data+'" download="'+escapeHtml(a.attachment.name)+'">'+escapeHtml(a.attachment.name)+'</a>'; }

  // load existing submission for current student
  var auth = getAuth();
  var statusEl = document.getElementById('saSubmissionStatus');
  statusEl.innerHTML = '';
  var submission = null;
  if(auth && auth.role === 'student'){
    submission = getSubmissions().find(s=> s.assignmentId === assignmentId && s.studentId === auth.id);
    if(submission){
      var gradeInfo = submission.grade ? '<div style="margin-top:8px;padding:8px;background:#ecfccb;border-radius:6px;color:#064e3b"><strong>Grade: '+escapeHtml(submission.grade)+'</strong></div>' : '';
      statusEl.innerHTML = '<div style="font-weight:700">Your Submission</div><div style="font-size:13px;color:var(--muted)">'+submission.date+'</div><div style="margin-top:6px">File: <a href="'+submission.file.data+'" download="'+escapeHtml(submission.file.name)+'">'+escapeHtml(submission.file.name)+'</a></div>' + gradeInfo;
    } else {
      statusEl.innerHTML = '<div style="font-weight:700;color:var(--muted)">No submission yet</div>';
    }
  } else {
    statusEl.innerHTML = '<div style="color:var(--muted)">Please login as a student to submit answers</div>';
  }

  // set a dataset so the submit handler knows which assignment
  var form = document.getElementById('studentSubmissionForm');
  form.dataset.assignmentId = assignmentId;
  
  // Show grade section for admins viewing student submissions
  var gradeSection = document.getElementById('saGradeSection');
  var gradeInput = document.getElementById('saGradeInput');
  if(auth && auth.role === 'admin' && submission){
    gradeSection.style.display = 'block';
    gradeInput.value = submission.grade || '';
    gradeInput.dataset.submissionId = submission.id;
  } else {
    gradeSection.style.display = 'none';
  }
  
  openModal('studentAssignmentModal');
}

// Setup form handlers for grade saving and submission
function setupFormHandlers(){
  var gradeSaveBtn = document.getElementById('saGradeSaveBtn');
  if(gradeSaveBtn && !gradeSaveBtn.dataset.listener){
    gradeSaveBtn.dataset.listener = '1';
    gradeSaveBtn.addEventListener('click', function(){
      var gradeInput = document.getElementById('saGradeInput');
      var submissionId = gradeInput.dataset.submissionId;
      var grade = gradeInput.value.trim();
      if(!submissionId) return showToast('Submission not found', 'error');
      if(!grade) return showToast('Please enter a grade', 'error');
      var submissions = getSubmissions();
      var sub = submissions.find(s=> s.id === submissionId);
      if(!sub) return showToast('Submission not found', 'error');
      sub.grade = grade;
      var student = getStudents().find(st=> st.id === sub.studentId);
      if(student){
        if(!student.grades) student.grades = {};
        var assignment = getAssignments().find(a=> a.id === sub.assignmentId);
        if(assignment) student.grades[assignment.courseId] = grade;
      }
      saveSubmissions(submissions);
      saveStudents(getStudents());
      showToast('Grade saved successfully!', 'success');
      closeModal('studentAssignmentModal');
      loadAssignments();
    });
  }
  
  var sform = document.getElementById('studentSubmissionForm');
  if(sform && !sform.dataset.listener){
    sform.dataset.listener = '1';
    sform.addEventListener('submit', function(e){
      e.preventDefault();
      var assignmentId = this.dataset.assignmentId;
      if(!assignmentId) return showToast('Assignment not selected', 'error');
      var auth = getAuth();
      if(!auth || auth.role !== 'student') return showToast('Please login as a student to submit', 'error');
      var fileInput = document.getElementById('studentSubmissionFile');
      var file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      if(!file) return showToast('Please choose a file to submit', 'error');

      var reader = new FileReader();
      reader.onload = function(ev){
        var data = ev.target.result;
        var submissions = getSubmissions();
        var existing = submissions.find(s=> s.assignmentId === assignmentId && s.studentId === auth.id);
        var submissionObj = {id: Date.now()+'', assignmentId: assignmentId, studentId: auth.id, studentName: auth.name, studentEmail: auth.email, file: {name: file.name, type: file.type, data: data}, date: new Date().toISOString().slice(0,10), status: 'Submitted'};
        if(existing){
          // replace existing
          existing.file = submissionObj.file;
          existing.date = submissionObj.date;
          existing.status = 'Submitted';
        } else {
          submissions.push(submissionObj);
        }
        saveSubmissions(submissions);
        showToast('Submission saved successfully!', 'success');
        try{ fileInput.value = ''; }catch(e){}
        // refresh modal status and assignment list
        try{ openAssignmentModal(assignmentId); }catch(e){}
        try{ loadAssignments(); }catch(e){}
      };
      reader.onerror = function(){ showToast('Failed to read file', 'error'); };
      reader.readAsDataURL(file);
    });
  }
}

document.addEventListener('DOMContentLoaded', function(){
  setupFormHandlers();
});

// Admin announcements
function loadAdminAnnouncements(){
  var anns = getAnnouncements();
  var container = document.getElementById('announcementsList');
  if(!container) return;
  container.innerHTML = '';
  if(anns.length === 0){
    container.innerHTML = '<div style="color:var(--muted)">No announcements</div>';
  }
  anns.slice().reverse().forEach(a=>{
    var div = document.createElement('div');
    div.style.padding = '12px';
    div.style.background = 'var(--soft)';
    div.style.borderRadius = '8px';
    div.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-weight:700">'+escapeHtml(a.title)+'</div><div style="font-size:13px;color:var(--muted)">'+(a.date||'')+'</div></div><div><button class="btn btn-danger" onclick="deleteAnnouncement(\''+a.id+'\')">Delete</button></div></div><div style="margin-top:8px;color:#0f172a">'+escapeHtml(a.content)+'</div>';
    container.appendChild(div);
  });
}

function deleteAnnouncement(id){
  if(!confirm('Delete this announcement?')) return;
  var anns = getAnnouncements();
  anns = anns.filter(a=> a.id !== id);
  saveAnnouncements(anns);
  loadAdminAnnouncements();
  loadStudentAnnouncements();
}

function escapeHtml(str){
  if(!str) return '';
  return String(str).replace(/[&<>"']/g, function(s){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[s]; });
}

// Student-facing announcements loader (read-only)
function loadStudentAnnouncements(){
  var anns = getAnnouncements();
  var target = document.getElementById('page-announcements');
  if(!target) return;
  var panel = target.querySelector('.panel');
  if(!panel) return;
  panel.innerHTML = '<div style="font-weight:700;font-size:18px;margin-bottom:16px">Announcements</div>';
  if(anns.length === 0){
    panel.innerHTML += '<div style="color:var(--muted);text-align:center;padding:40px">No announcements at the moment</div>';
    return;
  }
  anns.slice().reverse().forEach(function(a){
    var div = document.createElement('div');
    div.style.padding = '12px'; div.style.background = 'var(--soft)'; div.style.borderRadius = '8px'; div.style.marginBottom = '10px';
    div.innerHTML = '<div style="font-weight:700">'+escapeHtml(a.title)+'</div><div style="font-size:13px;color:var(--muted)">'+(a.date||'')+'</div><div style="margin-top:8px;color:#0f172a">'+escapeHtml(a.content)+'</div>';
    panel.appendChild(div);
  });
}

// Admin assignments
function loadAdminAssignments(){
  var assignments = getAssignments();
  var courses = getCourses();
  var tbody = document.querySelector('#assignmentTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  assignments.slice().reverse().forEach(a=>{
    var course = courses.find(c=> c.id === a.courseId);
    var courseName = course ? course.name : 'Unknown';
    var attachBtn = '';
    if(a.attachment && a.attachment.data){ attachBtn = ' <a class="btn" style="padding:6px 12px;font-size:13px" href="'+a.attachment.data+'" download="'+escapeHtml(a.attachment.name)+'">Download</a>'; }
    // show number of submissions for admin
    var submissions = getSubmissions();
    var submissionCount = submissions.filter(s=> s.assignmentId === a.id).length;
    var submissionsBadge = submissionCount ? ' <span style="background:#0ea5a4;color:white;padding:4px 8px;border-radius:6px;font-weight:700">'+submissionCount+' submitted</span>' : '';
    tbody.innerHTML += '<tr><td>'+courseName+'</td><td>'+a.title+'</td><td>'+a.dueDate+'</td><td><button class="btn" style="padding:6px 12px;font-size:13px" onclick="editAssignment(\''+a.id+'\')">Edit</button>'+attachBtn+submissionsBadge+' <button class="btn btn-danger" style="padding:6px 12px;font-size:13px" onclick="deleteAssignment(\''+a.id+'\')">Delete</button></td></tr>';
  });
}

// Admin: load submissions list
function loadAdminSubmissions(){
  var submissions = getSubmissions();
  var students = getStudents();
  var assignments = getAssignments();
  var courses = getCourses();
  var tbody = document.querySelector('#submissionsTable tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  if(submissions.length === 0){
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--muted)">No submissions yet</td></tr>';
    return;
  }
  submissions.slice().reverse().forEach(s=>{
    var student = students.find(st=> st.id === s.studentId) || {name: s.studentName || 'Guest'};
    var assignment = assignments.find(a=> a.id === s.assignmentId) || {title: 'Unknown', courseId: ''};
    var course = courses.find(c=> c.id === assignment.courseId) || null;
    var fileLink = s.file && s.file.data ? '<a href="'+s.file.data+'" download="'+escapeHtml(s.file.name)+'">Download</a>' : '';
    var gradeValue = s.grade || (students.find(st=> st.id === s.studentId) && students.find(st=> st.id === s.studentId).grades && students.find(st=> st.id === s.studentId).grades[assignment.courseId]) || '';
    tbody.innerHTML += '<tr><td>'+escapeHtml(student.name)+'</td><td>'+escapeHtml(assignment.title)+'</td><td>'+(course? escapeHtml(course.code+' - '+course.name): '')+'</td><td>'+fileLink+'</td><td>'+escapeHtml(s.date||'')+'</td><td><input id="grade_'+s.id+'" type="text" value="'+escapeHtml(gradeValue)+'" style="max-width:80px" /></td><td><button class="btn" onclick="saveSubmissionGrade(\''+s.id+'\')">Save Grade</button> <button class="btn btn-danger" onclick="deleteSubmission(\''+s.id+'\')">Delete</button></td></tr>';
  });
}

function saveSubmissionGrade(submissionId){
  var submissions = getSubmissions();
  var s = submissions.find(x=> x.id === submissionId);
  if(!s) return showToast('Submission not found', 'error');
  var grade = (document.getElementById('grade_'+submissionId)||{}).value.trim();
  if(!grade){ if(!confirm('Save empty grade?')) return; }
  // persist grade on submission and also update student's grade for that course
  s.grade = grade;
  s.status = 'Graded';
  saveSubmissions(submissions);

  // Update student's grades map
  var students = getStudents();
  var student = students.find(st=> st.id === s.studentId);
  if(student){
    var assignments = getAssignments();
    var assignment = assignments.find(a=> a.id === s.assignmentId);
    if(assignment){
      if(!student.grades) student.grades = {};
      student.grades[assignment.courseId] = grade;
      saveStudents(students);
    }
  }
  
  // Show success message pop-up
      showToast('Grade saved successfully! The student will see their updated grade.', 'success');  // Reload tables and broadcast updates to refresh student views in real-time
  loadAdminSubmissions();
  loadAdminAssignments();
  try{ if(_bc) _bc.postMessage({type:'submissions-updated',ts:Date.now()}); }catch(e){}
}

function deleteSubmission(id){
  if(!confirm('Delete this submission?')) return;
  var subs = getSubmissions();
  subs = subs.filter(x=> x.id !== id);
  saveSubmissions(subs);
  loadAdminSubmissions();
}

function editAssignment(id){
  var assignments = getAssignments();
  var assignment = assignments.find(a=> a.id === id);
  if(!assignment) return;
  document.getElementById('assignmentModalTitle').textContent = 'Edit Assignment';
  document.getElementById('maaCourse').value = assignment.courseId;
  document.getElementById('maaTitle').value = assignment.title;
  document.getElementById('maaDueDate').value = assignment.dueDate;
  document.getElementById('assignmentForm').dataset.assignmentId = id;
  // show existing attachment if present
  var attachEl = document.getElementById('maaExistingAttachment');
  if(attachEl){
    if(assignment.attachment && assignment.attachment.data){
      attachEl.innerHTML = 'Attached: <a href="'+assignment.attachment.data+'" download="'+escapeHtml(assignment.attachment.name)+'">'+escapeHtml(assignment.attachment.name)+'</a> <button class="btn btn-secondary" style="margin-left:8px;padding:6px 8px;font-size:12px" onclick="removeAssignmentAttachment(\''+assignment.id+'\')">Remove</button>';
    } else {
      attachEl.innerHTML = '';
    }
  }
  openModal('assignmentModal');
}

function removeAssignmentAttachment(id){
  if(!confirm('Remove the attachment from this assignment?')) return;
  var assignments = getAssignments();
  var a = assignments.find(x=> x.id === id);
  if(!a) return;
  a.attachment = null;
  saveAssignments(assignments);
  loadAdminAssignments();
  // if modal open, clear existing attachment element
  try{ var attachEl = document.getElementById('maaExistingAttachment'); if(attachEl) attachEl.innerHTML = ''; }catch(e){}
}

function deleteAssignment(id){
  if(confirm('Delete this assignment?')){
    var assignments = getAssignments();
    assignments = assignments.filter(a=> a.id !== id);
    saveAssignments(assignments);
    loadAdminAssignments();
    // also remove related submissions
    try{ var subs = getSubmissions(); subs = subs.filter(s=> s.assignmentId !== id); saveSubmissions(subs); }catch(e){}
  }
}

// populateStudentEnrollSelect removed along with enroll UI

// Admin pages
function loadAdminDashboard(){
  var students = getStudents();
  var courses = getCourses();
  var enrollments = students.reduce((s,st)=> s + st.courses.length, 0);
  document.getElementById('totalStudents').textContent = students.length;
  document.getElementById('totalCourses').textContent = courses.length;
  document.getElementById('totalEnrollments').textContent = enrollments;
  
  // Load recent activities
  loadAdminRecentUpdates();
}

function loadAdminRecentUpdates(){
  var students = getStudents();
  var courses = getCourses();
  var assignments = getAssignments();
  var submissions = getSubmissions();
  var datesheet = getDatesheet();
  var enquiries = getEnquiries();
  
  var updates = [];
  
  // Add recent enquiries
  enquiries.slice().reverse().slice(0, 5).forEach(e=>{
    var status = e.status === 'Answered' ? '✓ Answered' : '⏳ Pending';
    updates.push({
      type: 'enquiry',
      icon: '❓',
      title: 'Student Enquiry',
      message: e.studentName + ': ' + e.subject.substring(0, 40) + (e.subject.length > 40 ? '...' : '') + ' - ' + status,
      timestamp: e.date || new Date().toISOString().slice(0,10)
    });
  });
  
  // Add recent exam dates published
  datesheet.forEach(d=>{
    var course = courses.find(c=> c.id === d.courseId);
    updates.push({
      type: 'exam',
      icon: '📅',
      title: 'Exam Published',
      message: 'Exam date published for ' + (course ? course.code : 'Course') + ' on ' + d.date + ' at ' + d.time,
      timestamp: d.date
    });
  });
  
  // Add recent submissions
  submissions.slice().reverse().slice(0, 10).forEach(s=>{
    var student = students.find(st=> st.id === s.studentId);
    var assignment = assignments.find(a=> a.id === s.assignmentId);
    var statusText = s.grade ? 'Graded - ' + s.grade : 'Submitted';
    updates.push({
      type: 'submission',
      icon: '📤',
      title: 'Assignment Submission',
      message: (student ? student.name : 'Student') + ' submitted ' + (assignment ? assignment.title : 'Assignment') + ' - ' + statusText,
      timestamp: s.date
    });
  });
  
  // Add recent profile updates (students with lastSaved timestamp)
  students.slice().reverse().slice(0, 5).forEach(s=>{
    if(s.lastSaved){
      updates.push({
        type: 'profile',
        icon: '👤',
        title: 'Profile Updated',
        message: s.name + ' updated their profile',
        timestamp: s.lastSaved
      });
    }
  });
  
  // Add exam dates published
  datesheet.forEach(d=>{
    var course = courses.find(c=> c.id === d.courseId);
    updates.push({
      type: 'exam',
      icon: '📅',
      title: 'Exam Date Published',
      message: (course ? course.code : 'Course') + ' exam on ' + d.date + ' at ' + d.time,
      timestamp: d.timestamp || d.date
    });
  });
  
  // Add new assignments
  assignments.slice().reverse().slice(0, 5).forEach(a=>{
    var course = courses.find(c=> c.id === a.courseId);
    updates.push({
      type: 'assignment',
      icon: '📝',
      title: 'Assignment Posted',
      message: a.title + ' posted for ' + (course ? course.code : 'Course'),
      timestamp: a.dueDate
    });
  });
  
  // Sort by timestamp (most recent first)
  updates.sort((a,b)=> {
    var dateA = new Date(a.timestamp || 0);
    var dateB = new Date(b.timestamp || 0);
    return dateB - dateA;
  });
  
  // Limit to last 10
  updates = updates.slice(0, 10);
  
  var container = document.getElementById('adminRecentUpdates');
  if(!container) return;
  
  if(updates.length === 0){
    container.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:13px">No recent activities</div>';
    return;
  }
  
  container.innerHTML = '';
  updates.forEach(u=>{
    var bgColor = u.type === 'submission' || u.type === 'grading' ? '#dbeafe' : u.type === 'exam' ? '#fef3c7' : '#f0fdf4';
    var borderColor = u.type === 'submission' || u.type === 'grading' ? '#3b82f6' : u.type === 'exam' ? '#f59e0b' : '#10b981';
    container.innerHTML += '<div style="padding:12px;background:'+bgColor+';border-left:4px solid '+borderColor+';border-radius:6px">'+
      '<div style="display:flex;gap:8px;align-items:start">'+
        '<div style="font-size:16px">'+u.icon+'</div>'+
        '<div style="flex:1">'+
          '<div style="font-weight:600;color:#0f172a;font-size:13px">'+u.title+'</div>'+
          '<div style="font-size:12px;color:var(--muted);margin-top:2px">'+u.message+'</div>'+
        '</div>'+
      '</div>'+
    '</div>';
  });
}

function loadAdminStudents(){
  var students = getStudents();
  var tbody = document.querySelector('#studentTable tbody');
  tbody.innerHTML = '';
  students.forEach(s=> {
    var enrolledCount = s.courses.length;
    tbody.innerHTML += '<tr><td>'+s.name+'</td><td>'+s.roll+'</td><td>'+s.email+'</td><td>'+enrolledCount+'</td><td><button class="btn" style="padding:6px 12px;font-size:13px" onclick="viewStudentDetails(\''+s.id+'\')">View</button> <button class="btn" style="padding:6px 12px;font-size:13px" onclick="editStudent(\''+s.id+'\')">Edit</button> <button class="btn btn-danger" style="padding:6px 12px;font-size:13px" onclick="deleteStudent(\''+s.id+'\')">Delete</button></td></tr>';
  });
}

function viewStudentDetails(id){
  var students = getStudents();
  var student = students.find(s=> s.id === id);
  if(!student) return showToast('Student not found', 'error');
  
  // Store current student ID for live updates
  window._currentViewingStudentId = id;
  
  var courses = getCourses();
  var enrolledCourses = courses.filter(c=> student.courses.includes(c.id));
  
  // Set basic info
  document.getElementById('studentDetailsName').textContent = student.name;
  document.getElementById('studentDetailsRoll').textContent = 'Roll: ' + student.roll;
  document.getElementById('studentDetailsEmail').textContent = student.email;
  document.getElementById('studentDetailsCourses').textContent = enrolledCourses.length;
  
  // Set avatar
  var avatar = document.getElementById('studentDetailsAvatar');
  if(student.profilePicture && student.profilePicture.data){
    avatar.style.backgroundImage = 'url(' + student.profilePicture.data + ')';
    avatar.style.backgroundSize = 'cover';
    avatar.style.backgroundPosition = 'center';
    avatar.textContent = '';
  } else {
    avatar.style.backgroundImage = 'none';
    avatar.textContent = student.name.charAt(0).toUpperCase();
  }
  
  // Set profile details
  document.getElementById('sd_program').textContent = student.program || '-';
  document.getElementById('sd_branch').textContent = student.branch || '-';
  document.getElementById('sd_year').textContent = student.year || '-';
  document.getElementById('sd_section').textContent = student.section || '-';
  document.getElementById('sd_phone').textContent = student.phone || '-';
  document.getElementById('sd_dob').textContent = student.dob || '-';
  document.getElementById('sd_fatherName').textContent = student.fatherName || '-';
  document.getElementById('sd_fatherPhone').textContent = student.fatherPhone || '-';
  document.getElementById('sd_motherName').textContent = student.motherName || '-';
  document.getElementById('sd_motherPhone').textContent = student.motherPhone || '-';
  document.getElementById('sd_address').textContent = student.address || '-';
  
  // Calculate completion percentage
  var fields = ['name','roll','email','program','branch','year','section','phone','dob','fatherName','fatherPhone','motherName','motherPhone','address'];
  var filled = fields.filter(f=> student[f] && student[f].toString().trim() !== '').length;
  var completion = Math.round((filled / fields.length) * 100);
  document.getElementById('studentDetailsCompletion').textContent = completion + '%';
  
  // Highlight missing fields
  var missing = fields.filter(f=> !student[f] || student[f].toString().trim() === '');
  var missingText = missing.length > 0 ? missing.map(f=> {
    var labels = {name:'Full Name',roll:'Roll Number',email:'Email',program:'Program',branch:'Branch',year:'Year',section:'Section',phone:'Phone',dob:'DOB',fatherName:'Father Name',fatherPhone:'Father Phone',motherName:'Mother Name',motherPhone:'Mother Phone',address:'Address'};
    return labels[f] || f;
  }).join(', ') : 'All fields completed';
  document.getElementById('studentDetailsMissing').textContent = missingText;
  
  openModal('studentDetailsModal');
}

function loadAdminCourses(){
  var courses = getCourses();
  var tbody = document.querySelector('#courseTable tbody');
  tbody.innerHTML = '';
  courses.forEach(c=> {
    tbody.innerHTML += '<tr><td>'+c.code+'</td><td>'+c.name+'</td><td>'+c.instructor+'</td><td>'+c.credits+'</td><td><button class="btn" style="padding:6px 12px;font-size:13px" onclick="editCourse(\''+c.id+'\')">Edit</button> <button class="btn btn-danger" style="padding:6px 12px;font-size:13px" onclick="deleteCourse(\''+c.id+'\')">Delete</button></td></tr>';
  });
}

// CRUD operations
function editStudent(id){
  var students = getStudents();
  var student = students.find(s=> s.id === id);
  if(!student) return;
  document.getElementById('studentModalTitle').textContent = 'Edit Student';
  document.getElementById('mName').value = student.name;
  document.getElementById('mRoll').value = student.roll;
  document.getElementById('mEmail').value = student.email;
  document.getElementById('mProgram').value = student.program || '';
  document.getElementById('mBranch').value = student.branch || '';
  document.getElementById('mYear').value = student.year || '';
  document.getElementById('mSection').value = student.section || '';
  document.getElementById('mPhone').value = student.phone || '';
  document.getElementById('mDOB').value = student.dob || '';
  document.getElementById('mFatherName').value = student.fatherName || '';
  document.getElementById('mFatherPhone').value = student.fatherPhone || '';
  document.getElementById('mMotherName').value = student.motherName || '';
  document.getElementById('mMotherPhone').value = student.motherPhone || '';
  document.getElementById('mAddress').value = student.address || '';
  document.getElementById('studentForm').dataset.studentId = id;
  openModal('studentModal');
}

function deleteStudent(id){
  if(confirm('Delete this student?')){
    var students = getStudents();
    students = students.filter(s=> s.id !== id);
    saveStudents(students);
    loadAdminStudents();
  }
}

function editCourse(id){
  var courses = getCourses();
  var course = courses.find(c=> c.id === id);
  if(!course) return;
  document.getElementById('courseModalTitle').textContent = 'Edit Course';
  document.getElementById('mcCode').value = course.code;
  document.getElementById('mcName').value = course.name;
  document.getElementById('mcInstructor').value = course.instructor;
  document.getElementById('mcCredits').value = course.credits;
  document.getElementById('courseForm').dataset.courseId = id;
  openModal('courseModal');
}

function deleteCourse(id){
  if(confirm('Delete this course?')){
    var courses = getCourses();
    courses = courses.filter(c=> c.id !== id);
    saveCourses(courses);
    loadAdminCourses();
  }
}

// Toast notification system
function showToast(msg, type){
  type = type || 'success'; // 'success', 'error', 'info'
  var colors = {success:'#10b981', error:'#ff6b6b', info:'#3b82f6'};
  var toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;bottom:20px;right:20px;background:'+colors[type]+';color:white;padding:16px 20px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);z-index:9999;font-weight:600;animation:slideInLeft 0.3s ease-out;max-width:300px;word-wrap:break-word;font-size:14px';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(function(){
    toast.style.animation = 'fadeInUp 0.3s ease-out reverse';
    setTimeout(function(){ toast.remove(); }, 300);
  }, 2500);
}

// Event listeners
document.addEventListener('DOMContentLoaded', function(){
  initData();
  document.getElementById('authForm').addEventListener('submit', handleAuth);
  // Use event delegation on #toggleText so the dynamically replaced link keeps working
  var toggleContainer = document.getElementById('toggleText');
  if(toggleContainer){
    toggleContainer.addEventListener('click', function(e){
      var t = e.target || e.srcElement;
      if(t && t.id === 'toggleLink'){
        e.preventDefault();
        toggleAuthMode();
      }
    });
  }
  document.querySelectorAll('.role-btn').forEach(b=> b.addEventListener('click', function(){
    document.querySelectorAll('.role-btn').forEach(x=> x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('authBtn').textContent = b.dataset.role === 'admin' ? 'Login as Admin' : (document.getElementById('authForm').dataset.mode === 'register' ? 'Register' : 'Login as Student');
  }));

  document.getElementById('studentLogout').addEventListener('click', logout);
  document.getElementById('adminLogout').addEventListener('click', logout);

  document.querySelectorAll('.nav-item').forEach(item=> item.addEventListener('click', function(){
    var page = item.dataset.page;
    showPage(page);
    // Handle page-specific loading
    if(page === 'sdash') loadStudentDashboard();
    if(page === 'sprofile') loadStudentProfile();
    if(page === 'announcements') loadStudentAnnouncements();
    if(page === 'scourses') loadStudentCourses();
    if(page === 'enquiry') { updatePageTitle('Student Enquiry'); loadStudentEnquiries(); }
    
    if(page === 'assignments') loadAssignments();
    if(page === 'datesheet') loadStudentDatesheet();
    if(page === 'aannouncements') loadAdminAnnouncements();
    if(page === 'aassignments') loadAdminAssignments();
      if(page === 'asubmissions') loadAdminSubmissions();
    if(page === 'adatesheet') loadAdminDatesheet();
    if(page === 'aenquiries') loadAdminEnquiries();
    
    if(page === 'adash') loadAdminDashboard();
    if(page === 'astudents') loadAdminStudents();
    if(page === 'acourses') loadAdminCourses();
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(n=> n.classList.remove('active'));
    item.classList.add('active');
  }));

  // Profile edit/save button handler
  var pEditBtn = document.getElementById('pEditBtn');
  if(pEditBtn){
    pEditBtn.addEventListener('click', function(){
      var auth = getAuth();
      if(!auth || auth.role !== 'student') return showToast('Please login as a student to edit profile', 'error');
      var studentId = auth.id;
      var inputs = ['pName','pRoll','pProgram','pBranch','pYear','pSection','pPhone','pDOB','pFatherName','pFatherPhone','pMotherName','pMotherPhone','pAddress'];
      var isEditing = pEditBtn.dataset.editing === '1';
      if(!isEditing){
        // enable editing
        inputs.forEach(id=> { var el = document.getElementById(id); if(el) el.removeAttribute('readonly'); });
        pEditBtn.textContent = 'Save';
        pEditBtn.dataset.editing = '1';
        return;
      }
      // save
      var students = getStudents();
      var student = students.find(s=> s.id === studentId);
      if(!student) return showToast('Student record not found', 'error');
      student.name = (document.getElementById('pName')||{value:''}).value.trim();
      student.roll = (document.getElementById('pRoll')||{value:''}).value.trim();
      student.email = (document.getElementById('pEmail')||{value:''}).value.trim();
      student.program = (document.getElementById('pProgram')||{value:''}).value.trim();
      student.branch = (document.getElementById('pBranch')||{value:''}).value.trim();
      student.year = (document.getElementById('pYear')||{value:''}).value.trim();
      student.section = (document.getElementById('pSection')||{value:''}).value.trim();
      student.phone = (document.getElementById('pPhone')||{value:''}).value.trim();
      student.dob = (document.getElementById('pDOB')||{value:''}).value;
      student.fatherName = (document.getElementById('pFatherName')||{value:''}).value.trim();
      student.fatherPhone = (document.getElementById('pFatherPhone')||{value:''}).value.trim();
      student.motherName = (document.getElementById('pMotherName')||{value:''}).value.trim();
      student.motherPhone = (document.getElementById('pMotherPhone')||{value:''}).value.trim();
      student.address = (document.getElementById('pAddress')||{value:''}).value.trim();
      saveStudents(students);
      // disable editing
      inputs.forEach(id=> { var el = document.getElementById(id); if(el) el.setAttribute('readonly',''); });
      pEditBtn.textContent = 'Edit';
      pEditBtn.dataset.editing = '0';
      // update auth display name
      var authObj = getAuth(); authObj.name = student.name; setAuth(authObj);
      document.getElementById('studentName').textContent = student.name;
      document.getElementById('studentAvatar').textContent = student.name.charAt(0).toUpperCase();
      showToast('Profile saved successfully!', 'success');
    });
  }

  // Student avatar upload/remove handlers
  var studentAvatar = document.getElementById('studentAvatar');
  if(studentAvatar){
    studentAvatar.addEventListener('click', function(){
      var menu = document.getElementById('avatarMenu');
      if(menu) menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    });
  }
  
  var avatarUploadBtn = document.getElementById('avatarUploadBtn');
  if(avatarUploadBtn){
    avatarUploadBtn.addEventListener('click', function(){
      document.getElementById('studentAvatarInput').click();
    });
  }
  
  var studentAvatarInput = document.getElementById('studentAvatarInput');
  if(studentAvatarInput){
    studentAvatarInput.addEventListener('change', function(){
      var file = this.files && this.files[0];
      if(!file) return;
      var reader = new FileReader();
      reader.onload = function(e){
        var auth = getAuth();
        var students = getStudents();
        var student = students.find(s=> s.id === auth.id);
        if(!student) return;
        student.profilePicture = {name: file.name, type: file.type, data: e.target.result};
        saveStudents(students);
        renderStudentAvatar();
        document.getElementById('avatarMenu').style.display = 'none';
        showToast('Profile picture updated successfully!', 'success');
      };
      reader.readAsDataURL(file);
    });
  }
  
  var avatarRemoveBtn = document.getElementById('avatarRemoveBtn');
  if(avatarRemoveBtn){
    avatarRemoveBtn.addEventListener('click', function(){
      if(!confirm('Remove profile picture?')) return;
      var auth = getAuth();
      var students = getStudents();
      var student = students.find(s=> s.id === auth.id);
      if(!student) return;
      student.profilePicture = null;
      saveStudents(students);
      var avatar = document.getElementById('studentAvatar');
      avatar.style.backgroundImage = 'none';
      avatar.textContent = auth.name.charAt(0).toUpperCase();
      document.getElementById('avatarMenu').style.display = 'none';
      showToast('Profile picture removed', 'info');
    });
  }

  // Admin Datesheet Form
  var datesheetForm = document.getElementById('datesheetForm');
  if(datesheetForm){
    datesheetForm.addEventListener('submit', function(e){
      e.preventDefault();
      var courseId = document.getElementById('dsCourseSel').value;
      var examDate = document.getElementById('dsExamDate').value;
      var examTime = document.getElementById('dsExamTime').value;
      if(!courseId){ showToast('Please select a course', 'error'); return; }
      if(!examDate){ showToast('Please select an exam date', 'error'); return; }
      if(!examTime){ showToast('Please select an exam time', 'error'); return; }
      var datesheet = getDatesheet();
      var existing = datesheet.find(d=> d.courseId === courseId);
      if(existing){
        existing.date = examDate;
        existing.time = examTime;
      } else {
        datesheet.push({courseId: courseId, date: examDate, time: examTime});
      }
      saveDatesheet(datesheet);
      datesheetForm.reset();
      loadAdminDatesheet();
      loadStudentDatesheet();
      showToast('Exam date saved successfully!', 'success');
    });
  }

  // Student enroll button from My Courses
  var enrollFromCoursesBtn = document.getElementById('enrollFromCoursesBtn');
  if(enrollFromCoursesBtn){
    enrollFromCoursesBtn.addEventListener('click', function(){
      loadAvailableCoursesForEnroll();
      openModal('enrollModal');
    });
  }
  var annForm = document.getElementById('adminAnnouncementForm');
  if(annForm){
    annForm.addEventListener('submit', function(e){
      e.preventDefault();
      var title = document.getElementById('annTitle').value.trim();
      var content = document.getElementById('annContent').value.trim();
      var date = document.getElementById('annDate').value || new Date().toISOString().slice(0,10);
      if(!title){ showToast('Please provide a title', 'error'); return; }
      var anns = getAnnouncements();
      anns.push({id:Date.now()+'',title:title,content:content,date:date});
      saveAnnouncements(anns);
      annForm.reset();
      loadAdminAnnouncements();
      loadStudentAnnouncements();
      showToast('Announcement saved', 'success');
    });
  }

  var studentEnquiryForm = document.getElementById('studentEnquiryForm');
  if(studentEnquiryForm){
    studentEnquiryForm.addEventListener('submit', function(e){
      e.preventDefault();
      var subject = document.getElementById('enquirySubject').value.trim();
      var message = document.getElementById('enquiryMessage').value.trim();
      if(!subject || !message){ showToast('Please fill subject and message', 'error'); return; }
      var auth = getAuth();
      var studentId = null, studentName = '', studentEmail = '';
      if(auth && auth.role === 'student'){
        studentId = auth.id; studentName = auth.name; studentEmail = auth.email;
      } else {
        // allow guest submission with name/email
        var gName = (document.getElementById('enquiryName')||{value:''}).value.trim();
        var gEmail = (document.getElementById('enquiryEmail')||{value:''}).value.trim();
        if(!gName || !gEmail){ showToast('Please provide your name and email to submit as guest', 'error'); return; }
        studentId = 'guest-'+Date.now(); studentName = gName; studentEmail = gEmail;
      }
      var enquiries = getEnquiries();
      enquiries.push({id:Date.now()+'',studentId:studentId,studentName:studentName,studentEmail:studentEmail,subject:subject,message:message,date:new Date().toISOString().slice(0,10),reply:null,status:'Pending'});
      saveEnquiries(enquiries);
      studentEnquiryForm.reset();
      updateEnquiryFormVisibility();
      loadStudentEnquiries();
      showToast('Enquiry submitted successfully', 'success');
    });
  }

  // initialize visibility for enquiry guest fields
  try{ updateEnquiryFormVisibility(); }catch(e){}

  // Student enroll handlers removed with My Courses page

  document.getElementById('addStudentBtn').addEventListener('click', function(){
    document.getElementById('studentModalTitle').textContent = 'Add Student';
    document.getElementById('studentForm').reset();
    document.getElementById('studentForm').dataset.studentId = '';
    openModal('studentModal');
  });

  document.getElementById('studentForm').addEventListener('submit', function(e){
    e.preventDefault();
    var name = document.getElementById('mName').value.trim();
    var roll = document.getElementById('mRoll').value.trim();
    var email = document.getElementById('mEmail').value.trim();
    var program = document.getElementById('mProgram').value.trim();
    var branch = document.getElementById('mBranch').value.trim();
    var year = document.getElementById('mYear').value.trim();
    var section = document.getElementById('mSection').value.trim();
    var phone = document.getElementById('mPhone').value.trim();
    var dob = document.getElementById('mDOB').value;
    var fatherName = document.getElementById('mFatherName').value.trim();
    var fatherPhone = document.getElementById('mFatherPhone').value.trim();
    var motherName = document.getElementById('mMotherName').value.trim();
    var motherPhone = document.getElementById('mMotherPhone').value.trim();
    var address = document.getElementById('mAddress').value.trim();
    var id = this.dataset.studentId;

    if(!name || !roll || !email){ showToast('Please fill all fields', 'error'); return; }

    var students = getStudents();
    if(id){
      var student = students.find(s=> s.id === id);
      if(student){
        student.name = name;
        student.roll = roll;
        student.email = email;
        student.program = program;
        student.branch = branch;
        student.year = year;
        student.section = section;
        student.phone = phone;
        student.dob = dob;
        student.fatherName = fatherName;
        student.fatherPhone = fatherPhone;
        student.motherName = motherName;
        student.motherPhone = motherPhone;
        student.address = address;
      }
    } else {
      if(students.find(s=> s.email === email)){ showToast('Email already exists', 'error'); return; }
      students.push({id:Date.now()+'',name:name,roll:roll,email:email,courses:[],grades:{},program:program,branch:branch,year:year,section:section,phone:phone,dob:dob,fatherName:fatherName,fatherPhone:fatherPhone,motherName:motherName,motherPhone:motherPhone,address:address});
    }
    saveStudents(students);
    closeModal('studentModal');
    loadAdminStudents();
  });

  document.getElementById('addCourseBtn').addEventListener('click', function(){
    document.getElementById('courseModalTitle').textContent = 'Add Course';
    document.getElementById('courseForm').reset();
    document.getElementById('courseForm').dataset.courseId = '';
    openModal('courseModal');
  });

  document.getElementById('courseForm').addEventListener('submit', function(e){
    e.preventDefault();
    var code = document.getElementById('mcCode').value.trim();
    var name = document.getElementById('mcName').value.trim();
    var instructor = document.getElementById('mcInstructor').value.trim();
    var credits = parseInt(document.getElementById('mcCredits').value) || 0;
    var id = this.dataset.courseId;

    if(!code || !name || !instructor || !credits){ showToast('Please fill all fields', 'error'); return; }

    var courses = getCourses();
    var isNew = !id;
    if(id){
      var course = courses.find(c=> c.id === id);
      if(course){
        course.code = code;
        course.name = name;
        course.instructor = instructor;
        course.credits = credits;
      }
    } else {
      courses.push({id:Date.now()+'',code:code,name:name,instructor:instructor,credits:credits});
    }
    saveCourses(courses);
    closeModal('courseModal');
    loadAdminCourses();
    showToast(isNew ? 'Course added successfully!' : 'Course updated successfully!', 'success');
  });

  // Assignment form handlers
  var assignmentCourseSelect = document.getElementById('maaCourse');
  if(assignmentCourseSelect){
    var courses = getCourses();
    assignmentCourseSelect.innerHTML = '<option value="">-- Select Course --</option>';
    courses.forEach(c=> {
      var opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.code + ' - ' + c.name;
      assignmentCourseSelect.appendChild(opt);
    });
  }

  document.getElementById('addAssignmentBtn').addEventListener('click', function(){
    document.getElementById('assignmentModalTitle').textContent = 'Add Assignment';
    document.getElementById('assignmentForm').reset();
    document.getElementById('assignmentForm').dataset.assignmentId = '';
    openModal('assignmentModal');
  });

  document.getElementById('assignmentForm').addEventListener('submit', function(e){
    e.preventDefault();
    var courseId = document.getElementById('maaCourse').value;
    var title = document.getElementById('maaTitle').value.trim();
    var dueDate = document.getElementById('maaDueDate').value;
    var id = this.dataset.assignmentId;
    if(!courseId || !title || !dueDate){ showToast('Please fill all required fields', 'error'); return; }

    var assignments = getAssignments();
    var fileInput = document.getElementById('maaAttachment');
    var file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

    function persistAssignment(attachmentObj){
      if(id){
        var assignment = assignments.find(a=> a.id === id);
        if(assignment){
          assignment.courseId = courseId;
          assignment.title = title;
          assignment.dueDate = dueDate;
          // if attachmentObj is undefined => keep existing; if null => remove; else set
          if(attachmentObj !== undefined) assignment.attachment = attachmentObj;
        }
      } else {
        var newA = {id:Date.now()+'',courseId:courseId,title:title,dueDate:dueDate};
        if(attachmentObj) newA.attachment = attachmentObj;
        assignments.push(newA);
      }
      saveAssignments(assignments);
      closeModal('assignmentModal');
      // reset file input and existing attachment display
      try{ if(fileInput) fileInput.value = ''; var attachEl = document.getElementById('maaExistingAttachment'); if(attachEl) attachEl.innerHTML = ''; }catch(e){}
      loadAdminAssignments();
    }

    if(file){
      var reader = new FileReader();
      reader.onload = function(ev){
        var data = ev.target.result;
        var attachmentObj = {name: file.name, type: file.type, data: data};
        persistAssignment(attachmentObj);
      };
      reader.onerror = function(){ showToast('Failed to read attachment', 'error'); persistAssignment(undefined); };;
      reader.readAsDataURL(file);
    } else {
      // no new file chosen: preserve existing attachment when editing, or none when creating
      if(id){
        // indicate undefined so persistAssignment keeps existing attachment
        persistAssignment(undefined);
      } else {
        persistAssignment(null);
      }
    }
  });

  // Add Exam Date Handler
  document.getElementById('addExamDateBtn').addEventListener('click', function(){
    var courseId = document.getElementById('dsCourseSel').value;
    var date = document.getElementById('dsDate').value;
    var time = document.getElementById('dsTime').value;
    
    if(!courseId || !date || !time){
      showToast('Please select course, date, and time', 'error');
      return;
    }
    
    var datesheet = getDatesheet();
    var courses = getCourses();
    var course = courses.find(c=> c.id === courseId);
    
    // Check if exam date already exists for this course
    var existingIndex = datesheet.findIndex(d=> d.courseId === courseId);
    
    if(existingIndex >= 0){
      // Update existing
      datesheet[existingIndex].date = date;
      datesheet[existingIndex].time = time;
      datesheet[existingIndex].timestamp = new Date().toISOString();
      showToast('Exam date updated for ' + (course ? course.code : 'Course'), 'success');
    } else {
      // Add new
      datesheet.push({
        courseId: courseId,
        date: date,
        time: time,
        timestamp: new Date().toISOString()
      });
      showToast('Exam date added for ' + (course ? course.code : 'Course'), 'success');
    }
    
    saveDatesheet(datesheet);
    
    // Clear form
    document.getElementById('dsCourseSel').value = '';
    document.getElementById('dsDate').value = '';
    document.getElementById('dsTime').value = '';
    
    loadAdminDatesheet();
  });

  // Enroll UI removed; enroll button handler deleted

  document.getElementById('saveGradesBtn').addEventListener('click', function(){
    showToast('Grades saved successfully!', 'success');
  });
});