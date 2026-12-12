-- Demo data. All demo accounts use password: 123456
INSERT INTO users (id, full_name, email, password_hash, role) VALUES
 (1,'Sinh vien A','sv01@campusfix.test','$2a$10$K4VOpnwL/24ck1SKpMGWJORYy6/OVJ7DzQzce9LwEUXo9kCcDQ1yG','user'),
 (2,'Giang vien B','gv01@campusfix.test','$2a$10$K4VOpnwL/24ck1SKpMGWJORYy6/OVJ7DzQzce9LwEUXo9kCcDQ1yG','user'),
 (3,'Quan ly C','manager@campusfix.test','$2a$10$K4VOpnwL/24ck1SKpMGWJORYy6/OVJ7DzQzce9LwEUXo9kCcDQ1yG','manager'),
 (4,'Ky thuat D','tech1@campusfix.test','$2a$10$K4VOpnwL/24ck1SKpMGWJORYy6/OVJ7DzQzce9LwEUXo9kCcDQ1yG','technician'),
 (5,'Ky thuat E','tech2@campusfix.test','$2a$10$K4VOpnwL/24ck1SKpMGWJORYy6/OVJ7DzQzce9LwEUXo9kCcDQ1yG','technician');

INSERT INTO requests (id,title,description,location,category,priority,status,created_by,assigned_to) VALUES
 (1,'Den phong hoc bi chay','Hai bong den o day cuoi khong sang','Phong A2-301','electric','medium','New',1,NULL),
 (2,'Voi nuoc ro ri','Voi nuoc nha ve sinh tang 2 ro lien tuc','Nha B1 - WC tang 2','water','high','Assigned',2,4),
 (3,'May chieu khong len hinh','Day HDMI long, khong nhan tin hieu','Phong C1-105','network','low','In Progress',1,5),
 (4,'Ghe gay chan','Hai ghe o day sau bi gay','Phong A1-204','furniture','low','Done',2,4);

INSERT INTO request_history (request_id,old_status,new_status,note,changed_by) VALUES
 (1,NULL,'New','Request created',1),
 (2,NULL,'New','Request created',2),(2,'New','Assigned','Assigned to technician',3),
 (3,NULL,'New','Request created',1),(3,'New','Assigned','Assigned to technician',3),(3,'Assigned','In Progress','Started work',5),
 (4,NULL,'New','Request created',2),(4,'New','Assigned','Assigned to technician',3),(4,'Assigned','In Progress','Started work',4),(4,'In Progress','Done','Replaced 2 chairs',4);

INSERT INTO notifications (user_id,request_id,message) VALUES
 (4,2,'You were assigned request #2: Voi nuoc ro ri'),
 (2,4,'Your request #4 is now Done');
