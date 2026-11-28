
        function scan() {
            var host = $(".host").val().trim();
            var port = $(".port").val().trim();
            var userPath = $(".user").val().trim();
            var passwPath = $(".passw").val().trim();

            var userFileInput = document.getElementById("user_file");
            var passwFileInput = document.getElementById("passw_file");
            var userFile = (userFileInput && userFileInput.files.length > 0) ? userFileInput.files[0] : null;
            var passwFile = (passwFileInput && passwFileInput.files.length > 0) ? passwFileInput.files[0] : null;

            var isUserUpload = $("#user-upload").hasClass("active");
            var isPassUpload = $("#pass-upload").hasClass("active");

            var status = true;
            var csrftoken = $("input[name=csrfmiddlewaretoken]").val();
            const txtExtensionRegex = /\.txt$/i;

            if (host === "") {
                status = false;
                Message("Please enter a host name", 'Error', 'error');
                return;
            }

            // Validate User List
            if (isUserUpload) {
                if (!userFile) {
                    status = false;
                    Message("Please choose a user list .txt file from your desktop", 'Error', 'error');
                    return;
                }
                if (!txtExtensionRegex.test(userFile.name)) {
                    status = false;
                    Message("Uploaded user list must be a .txt file", 'Error', 'error');
                    return;
                }
            } else {
                if (userPath === "") {
                    status = false;
                    Message("Please enter a user list path", 'Error', 'error');
                    return;
                }
                if (!txtExtensionRegex.test(userPath)) {
                    status = false;
                    Message("Please enter the path of a .txt user file", 'Error', 'error');
                    return;
                }
            }

            // Validate Password List
            if (isPassUpload) {
                if (!passwFile) {
                    status = false;
                    Message("Please choose a password list .txt file from your desktop", 'Error', 'error');
                    return;
                }
                if (!txtExtensionRegex.test(passwFile.name)) {
                    status = false;
                    Message("Uploaded password list must be a .txt file", 'Error', 'error');
                    return;
                }
            } else {
                if (passwPath === "") {
                    status = false;
                    Message("Please enter a password list path", 'Error', 'error');
                    return;
                }
                if (!txtExtensionRegex.test(passwPath)) {
                    status = false;
                    Message("Please enter the path of a .txt password file", 'Error', 'error');
                    return;
                }
            }

            if (status) {
                var formData = new FormData();
                formData.append('host', host);
                formData.append('port', port ? port : 22);

                if (isUserUpload && userFile) {
                    formData.append('user_file', userFile);
                } else {
                    formData.append('user', userPath);
                }

                if (isPassUpload && passwFile) {
                    formData.append('passw_file', passwFile);
                } else {
                    formData.append('passw', passwPath);
                }

                $.ajax({
                    type: 'POST',
                    url: '/scan',
                    headers: {
                        'X-CSRFToken': csrftoken
                    },
                    data: formData,
                    processData: false,
                    contentType: false,
                    beforeSend: function() {
                        $(".start_scan").prop("disabled", true);
                        $(".stoped").hide();
                        $(".running").show();
                    },
                    success: function (response) {
                        if (response.hasOwnProperty('task_id')) {
                            var taskId = response.task_id;
                            CheckScanStatus(taskId);
                        } else if (response.hasOwnProperty('error')) {
                            $(".start_scan").prop("disabled", false);
                            $(".stoped").show();
                            $(".running").hide();
                            Message(response.error, 'Error', 'error');
                        }
                    },
                    error: function (xhr, status, error) {
                        $(".start_scan").prop("disabled", false);
                        $(".stoped").show();
                        $(".running").hide();
                        Message(error, 'Error', 'error');
                    },
                    dataType: 'json'
                });
            }
        }


        function CheckScanStatus(taskId) {
            var csrftoken = $("input[name=csrfmiddlewaretoken]").val();
 
            $.ajax({
                type: 'GET',
                url: '/CheckScanStatus',
                data: {
                    'task_id': taskId,
                    'job':"get_scan"
                },
                headers: {
                    'X-CSRFToken': csrftoken
                },
                success: function (response) {
                    if (response.hasOwnProperty('status')) {
                        var status = response.status;
                        if (status === 'SUCCESS') {
                            Message('Scan Successfull', 'Success', 'success');  
                            $(".start_scan").prop("disabled", false);
                            $(".stoped").show();
                            $(".running").hide();
                    $(".scan-wifi-spin").hide();
                        } else if (status === 'FAILURE') {
                            $(".start_scan").prop("disabled", false);
                            $(".stoped").show();
                            $(".running").hide();
                            Message(response.traceback, 'Error', 'error');
                           
                        } else {
                            setTimeout(function () {
                                CheckScanStatus(taskId);
                            }, 2000);
                        }
                    } else {
                        setTimeout(function () {
                            CheckScanStatus(taskId);
                        }, 2000);
                    }
                },
                error: function (xhr, status, error) {
                    $(".start_scan").prop("disabled", false);
                    $(".stoped").show();
                    $(".running").hide();
                    Message(error, 'Error', 'error');
                    // console.log(error);
                    setTimeout(function () {
                        CheckScanStatus(taskId);
                    }, 2000);
                },
                dataType: 'json',
      
            });
        }

 

  

   

            
    //       </ul>
    //     </div>
    //   </div>




function worker(data){
    // var template='<div class="card"><div class="card-body"><h5 class="card-title">'
    // var template2=' <div class="card"><div class="card-body"><h5 class="card-title">Scan Result</h5><ul class="list-group list-group-flush">';
    // var template3='  </ul> </div></div>'
    $.each(data, function(index, dict) {

        if(dict.error==true){
            Message(dict.error_content, 'Error', 'error'); 
        }
        else {
            $('.result').append('<li class="list-group-item">Found User : '+dict.user+':'+dict.pass+'</li>');
            // if(dict.from==="robbot"){
            // if(dict.found){
            //     template+='Robbot.txt Found</h5><div class="accordion accordion-flush" id="accordionFlushExample">'
            //     template+='<div class="accordion-item">'
            //     template+='<h2 class="accordion-header" id="flush-headingOne">'
            //     template+=' <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#flush-collapseOne" aria-expanded="false" aria-controls="flush-collapseOne">'
            //     template+='    Show Robot.txt Content'
            //     template+='  </button>'
            //     template+='  </h2>'
            //     template+=' <div id="flush-collapseOne" class="accordion-collapse collapse" aria-labelledby="flush-headingOne" data-bs-parent="#accordionFlushExample">'
            //     template+='   <div class="accordion-body">'+dict.content+'</div>'
            //     template+=' </div>'
            //     template+='  </div></div></div></div>'
        //     }else{
        //         template+='Robbot.txt Not Found</h5>'
        //         template+=' </div>'
        //         template+='  </div>'
        //     }
        // }
       
        // else if(dict.from==="scanner"){
            
        //       if(dict.response==200){
        //         template2+='<li class="list-group-item">Found <a href="'+dict.link+'">'+dict.link+'</a></li>'
        //         console.log('found'+dict.link);
        //       }else{
        //         template2+='<li class="list-group-item">Found (High Chance for Redirection Vulnerability)<a href="'+dict.link+'">'+dict.link+'</a></li>'
        //       }
      
        //     }
           
            
        // }  // Do whatever you want with the key-value pairs here
  
        }
      });
    //   template=template+template2+template3;
    //   $('.result').html(template);
}

		var socket = new WebSocket('ws://localhost:8000/ws/output/')
		socket.onmessage=function(event){
			var message=event.data;
            worker(JSON.parse(message));

		}
