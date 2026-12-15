/* Shared labels for the paper picker and daily practice. */
(function () {
  'use strict';
  const papers = {
    AE: 'Aerospace Engineering',
    AG: 'Agricultural Engineering',
    AR: 'Architecture and Planning',
    BM: 'Biomedical Engineering',
    BT: 'Biotechnology',
    CE: 'Civil Engineering',
    CH: 'Chemical Engineering',
    CS: 'Computer Science and Information Technology',
    CY: 'Chemistry',
    DA: 'Data Science and Artificial Intelligence',
    EC: 'Electronics and Communication Engineering',
    EE: 'Electrical Engineering',
    ES: 'Environmental Science and Engineering',
    EY: 'Ecology and Evolution',
    GE: 'Geomatics Engineering',
    GG: 'Geology and Geophysics',
    IN: 'Instrumentation Engineering',
    MA: 'Mathematics',
    ME: 'Mechanical Engineering',
    MN: 'Mining Engineering',
    MT: 'Metallurgical Engineering',
    NM: 'Naval Architecture and Marine Engineering',
    PE: 'Petroleum Engineering',
    PH: 'Physics',
    PI: 'Production and Industrial Engineering',
    RA: 'Robotics and Automation',
    ST: 'Statistics',
    XE: 'Engineering Sciences',
    XH: 'Humanities and Social Sciences',
    XL: 'Life Sciences',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = papers;
  if (typeof window !== 'undefined') window.GaltiGateFamilies = papers;
})();
