/* gada.priyank - manual pages read by the `man` command in the Linux terminal.
 * summary is what `man -k <word>` searches. The lab flags sit inside the page text.
 */
(function () {
  'use strict';
  const HH = window.HH;

  HH.MAN_PAGES = {
    nc: {
      section: 1,
      summary: 'arbitrary TCP and UDP network connections (netcat)',
      text: `NC(1)                     General Commands Manual                    NC(1)

NAME
       nc - arbitrary TCP and UDP network connections (netcat)

SYNOPSIS
       nc [-l] [-v] [-z] <host> <port>

DESCRIPTION
       nc reads and writes data across network connections, using TCP or UDP.
       With -z it only checks whether a port accepts connections, without
       sending data. This is the basis of many simple port scanners.

       Lab note: this page is used in the port-check exercise.
       Flag: FLAG{man_nc_read}

OPTIONS
       -l      listen for an incoming connection
       -v      verbose output
       -z      zero-I/O mode: check ports only

SEE ALSO
       ss(8), ip(8)`
    },

    ss: {
      section: 8,
      summary: 'investigate network sockets and connections',
      text: `SS(8)                                                             SS(8)

NAME
       ss - investigate network sockets and connections

SYNOPSIS
       ss [options] [filter]

DESCRIPTION
       ss shows open sockets and listening ports. ss -tlnp lists the TCP
       ports that are listening, and the program that owns each one.

       Related page check: FLAG{man_related_found}

SEE ALSO
       nc(1), ip(8)`
    },

    ip: {
      section: 8,
      summary: 'show and manipulate network devices and routes',
      text: `IP(8)                                                             IP(8)

NAME
       ip - show and manipulate network devices and routes

SYNOPSIS
       ip link show
       ip addr show

DESCRIPTION
       The ip command shows network interfaces (link), addresses (addr) and
       routing tables (route). ip link show lists each device and its state.

SEE ALSO
       ss(8)`
    },

    ls: {
      section: 1,
      summary: 'list directory contents',
      text: `LS(1)                     User Commands                        LS(1)

NAME
       ls - list directory contents

SYNOPSIS
       ls [OPTION]... [FILE]...

DESCRIPTION
       List information about the FILEs, the current directory by default.
       Entries starting with a dot are hidden unless -a is given.

       Lab note: Flag: FLAG{man_ls_cd_read}

OPTIONS
       -a, --all    do not ignore entries starting with .
       -l           use a long listing format

SEE ALSO
       cd(1)`
    },

    cd: {
      section: 1,
      summary: 'change the working directory (shell builtin)',
      text: `CD(1)                     Shell Builtins                       CD(1)

NAME
       cd - change the working directory

SYNOPSIS
       cd [directory]

DESCRIPTION
       Changes the current folder. With no argument it goes to your home
       folder. cd .. moves up one folder, and cd / goes to the root.

SEE ALSO
       ls(1), pwd(1)`
    },

    pwd: {
      section: 1,
      summary: 'print the name of the current working directory',
      text: `PWD(1)                    User Commands                        PWD(1)

NAME
       pwd - print the name of the current working directory

SYNOPSIS
       pwd

DESCRIPTION
       Prints the absolute path of the folder you are in.

SEE ALSO
       cd(1)`
    }
  };
})();
