const { createApp } = Vue;

createApp({
    data() {
        return {
            editingRange: false,
            editValues: { min: 0, max: 80 },
            parts: [],
            partNumberSearch: '',
            isDropdownOpen: false,
            currentTime: '',
            userName: 'John Doe',
            notifications: 3,
            lastUpdated: '2025/Sep/19 14:30:25',
            lastMachine: 'M-105',
            lastUser: 'Jane Smith',
            toasts: [],
            sortColumn: 'lastUpdated',
            sortDirection: 'desc',
            isDeleteMode: false,
            selectedRecords: [],
            editingRecord: null,
            formData: {
                partNumber: '',
                partFamily: '',
                machineNumber: '',
                cell: '',
                division: 'PMDA',
                cycleTime: ''
            },
            originalPartFamily: '',
            cycleTimeRange: [0, 80],
            records: []
        };
    },
    computed: {
        filteredParts() {
            return this.parts.filter(part => {
                const searchLower = this.partNumberSearch.toLowerCase();
                return part.part_number.toLowerCase().includes(searchLower) ||
                       part.part_name.toLowerCase().includes(searchLower);
            });
        },
        hasSearchFilters() {
            return this.formData.partNumber || this.formData.partFamily || 
                   this.formData.machineNumber || this.formData.cell;
        },
        filteredRecords() {
            if (!this.hasSearchFilters) {
                return this.records;
            }
            
            return this.records.filter(record => {
                const matchesField = (fieldValue, searchValue) => {
                    if (!searchValue) return true;
                    if (!fieldValue) return false;
                    return fieldValue.toString().toLowerCase().includes(searchValue.toLowerCase());
                };
                
                const cycleTime = parseFloat(record.cycleTime) || 0;
                const [min, max] = this.cycleTimeRange;
                
                return (
                    matchesField(record.partNumber, this.formData.partNumber) &&
                    matchesField(record.partFamily, this.formData.partFamily) &&
                    matchesField(record.machineNumber, this.formData.machineNumber) &&
                    matchesField(record.cell, this.formData.cell) &&
                    cycleTime >= min &&
                    cycleTime <= max
                );
            });
        },
        sortedAndFilteredRecords() {
            const filtered = this.filteredRecords;
            return [...filtered].sort((a, b) => {
                let aVal = a[this.sortColumn];
                let bVal = b[this.sortColumn];
                
                if (this.sortColumn === 'recordDate' || this.sortColumn === 'lastUpdated') {
                    aVal = new Date(aVal).getTime();
                    bVal = new Date(bVal).getTime();
                } else if (this.sortColumn === 'id' || this.sortColumn === 'cycleTime') {
                    aVal = parseFloat(aVal) || 0;
                    bVal = parseFloat(bVal) || 0;
                } else if (typeof aVal === 'string' && typeof bVal === 'string') {
                    aVal = aVal.toLowerCase();
                    bVal = bVal.toLowerCase();
                }
                
                if (this.sortDirection === 'asc') {
                    return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
                } else {
                    return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
                }
            });
        },
        hasDuplicate() {
            if (!this.formData.partNumber || !this.formData.machineNumber) {
                return null;
            }
            
            const partNumberToCheck = this.formData.partNumber.toString().toLowerCase().trim();
            const machineNumberToCheck = this.formData.machineNumber.toString().toLowerCase().trim();
            
            // Don't check if either field is empty after trimming
            if (!partNumberToCheck || !machineNumberToCheck) {
                return null;
            }
            
            const duplicate = this.records.find(record => {
                const recordPartNumber = (record.partNumber || '').toString().toLowerCase().trim();
                const recordMachineNumber = (record.machineNumber || '').toString().toLowerCase().trim();
                
                return recordPartNumber === partNumberToCheck && 
                       recordMachineNumber === machineNumberToCheck;
            });
            
            return duplicate || null;
        }
    },
    methods: {
        showToast(message, type = 'success') {
            const id = Date.now();
            const toast = { id, message, type };
            this.toasts.push(toast);
            
            setTimeout(() => {
                this.removeToast(id);
            }, type === 'error' ? 5000 : 3000);
        },
        removeToast(id) {
            const index = this.toasts.findIndex(t => t.id === id);
            if (index > -1) {
                this.toasts.splice(index, 1);
            }
        },
        updateTime() {
            const now = new Date();
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            
            const year = now.getFullYear();
            const month = months[now.getMonth()];
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            
            this.currentTime = `${year}/${month}/${day} ${hours}:${minutes}:${seconds}`;
        },
        formatDateTime(date) {
            const dateObj = date instanceof Date ? date : new Date(date);
            
            if (isNaN(dateObj.getTime())) {
                return 'Invalid Date';
            }

            const options = { 
                year: 'numeric', 
                month: 'short', 
                day: '2-digit', 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false,
                timeZone: 'America/Toronto'
            };
            const formattedDate = dateObj.toLocaleString('en-CA', options);
            return formattedDate.replace(',', '');
        },
        sortBy(column) {
            if (this.sortColumn === column) {
                this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                this.sortColumn = column;
                this.sortDirection = 'asc';
            }
        },
        clearForm() {
            this.formData = {
                partNumber: '',
                partFamily: '',
                machineNumber: '',
                cell: '',
                division: 'PMDA',
                cycleTime: ''
            };
            this.partNumberSearch = '';
            this.originalPartFamily = '';
            this.cycleTimeRange = [0, 80];
        },
        async addRecord() {
            const duplicate = this.hasDuplicate;
            if (duplicate) {
                this.showToast(
                    `Duplicate record detected! Record ID ${duplicate.id} already has Part Number "${duplicate.partNumber}" and Machine Number "${duplicate.machineNumber}". Please edit the existing record or use different values.`,
                    'error'
                );
                this.$nextTick(() => {
                    const rowElement = document.querySelector(`tr[data-record-id="${duplicate.id}"]`);
                    if (rowElement) {
                        rowElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        rowElement.style.backgroundColor = '#ffe6e6';
                        setTimeout(() => {
                            rowElement.style.backgroundColor = '';
                        }, 3000);
                    }
                });
                return;
            }
            
            try {
                if (!this.formData.partNumber || !this.formData.partFamily || 
                    !this.formData.machineNumber || !this.formData.cell || 
                    !this.formData.division || !this.formData.cycleTime) {
                    this.showToast('Please fill in all required fields', 'error');
                    return;
                }

                const response = await fetch('/api/records', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        partNumber: this.formData.partNumber,
                        partFamily: this.formData.partFamily,
                        machineNumber: this.formData.machineNumber,
                        cell: this.formData.cell,
                        division: this.formData.division,
                        cycleTime: this.formData.cycleTime
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Failed to add record');
                }

                const result = await response.json();
                
                await this.loadRecords();
                this.clearForm();
                this.showToast('Record added successfully!', 'success');
                
                this.notifications++;
                this.updateTime();
                this.lastUpdated = this.currentTime;
                this.lastMachine = result.record.machineNumber;
                this.lastUser = this.userName;

            } catch (error) {
                console.error('Error adding record:', error);
                this.showToast('Failed to add record: ' + error.message, 'error');
            }
        },
        editRecord(id) {
            this.editingRecord = id;
        },
        cancelEdit() {
            this.editingRecord = null;
            this.loadRecords();
        },
        async saveRecord(record) {
            try {
                record.lastUpdated = new Date();
                
                const response = await fetch(`/api/records/${record.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        partNumber: record.partNumber,
                        partFamily: record.partFamily,
                        machineNumber: record.machineNumber,
                        cell: record.cell,
                        division: record.division,
                        cycleTime: record.cycleTime
                    })
                });
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                const result = await response.json();
                record.lastUpdated = result.record.lastUpdated;
                
                this.editingRecord = null;
                this.showToast('Record updated successfully!', 'success');
                
                this.updateTime();
                this.lastUpdated = this.currentTime;
                this.lastMachine = record.machineNumber;
                this.lastUser = this.userName;

            } catch (error) {
                console.error('Error saving record:', error);
                this.showToast('Failed to save record. Please try again.', 'error');
            }
        },
        async loadRecords() {
            try {
                const response = await fetch('/api/records');
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                this.records = await response.json();
            } catch (error) {
                console.error('Error loading records:', error);
                this.showToast('Failed to load records from server.', 'error');
            }
        },
        toggleDeleteMode() {
            this.isDeleteMode = !this.isDeleteMode;
            if (!this.isDeleteMode) {
                this.selectedRecords = [];
            }
        },
        toggleRecordSelection(id) {
            const index = this.selectedRecords.indexOf(id);
            if (index > -1) {
                this.selectedRecords.splice(index, 1);
            } else {
                this.selectedRecords.push(id);
            }
        },
        isRecordSelected(id) {
            return this.selectedRecords.includes(id);
        },
        async deleteSelectedRecords() {
            if (this.selectedRecords.length === 0) {
                this.showToast('Please select at least one record to delete', 'error');
                return;
            }

            const confirmMessage = `Are you sure you want to delete ${this.selectedRecords.length} record(s)? This action cannot be undone.`;
            if (!confirm(confirmMessage)) {
                return;
            }

            try {
                const deletePromises = this.selectedRecords.map(id => 
                    fetch(`/api/records/${id}`, {
                        method: 'DELETE'
                    }).then(response => {
                        if (!response.ok) {
                            throw new Error(`Failed to delete record ${id}`);
                        }
                        return response.json();
                    })
                );

                await Promise.all(deletePromises);
                await this.loadRecords();

                this.showToast(`Successfully deleted ${this.selectedRecords.length} record(s)`, 'success');
                this.selectedRecords = [];
                this.isDeleteMode = false;

            } catch (error) {
                console.error('Error deleting records:', error);
                this.showToast('Failed to delete some records. Please try again.', 'error');
            }
        },
        handleSliderChange(thumbIndex, e) {
            const value = parseFloat(e.target.value);
            
            if (thumbIndex === 0 && value >= this.cycleTimeRange[1] - 0.1) {
                this.cycleTimeRange[0] = this.cycleTimeRange[1] - 0.1;
            } else if (thumbIndex === 1 && value <= this.cycleTimeRange[0] + 0.1) {
                this.cycleTimeRange[1] = this.cycleTimeRange[0] + 0.1;
            } else {
                this.cycleTimeRange[thumbIndex] = value;
            }
        },
        openDropdown() {
            this.isDropdownOpen = true;
            setTimeout(() => {
                document.addEventListener('click', this.handleOutsideClick);
            }, 10);
        },
        closeDropdown() {
            this.isDropdownOpen = false;
            document.removeEventListener('click', this.handleOutsideClick);
        },
        handleOutsideClick(event) {
            if (!this.$refs.dropdownContainer.contains(event.target)) {
                this.closeDropdown();
            }
        },
        selectPart(partNumber) {
            this.formData.partNumber = partNumber;
            this.partNumberSearch = partNumber;
            this.closeDropdown();
            this.$refs.dropdownInput?.focus();
            
            const selectedPart = this.parts.find(p => p.part_number === partNumber);
            this.formData.partFamily = selectedPart?.part_name || '';
            this.originalPartFamily = selectedPart?.part_name || '';
            
            // Trigger duplicate check after selection!
            this.$nextTick(() => {
                this.checkForDuplicate();
            });
        },
        onInputBlur() {
            setTimeout(() => {
                if (!this.isDropdownOpen) return;
                const active = document.activeElement;
                if (!this.$refs.dropdownContainer.contains(active)) {
                    this.closeDropdown();
                }
            }, 100);
        },
        async loadParts() {
            try {
                const response = await fetch('/api/parts');
                if (!response.ok) throw new Error('Failed to load parts');
                this.parts = await response.json();
            } catch (error) {
                console.error('Error loading parts:', error);
                this.showToast('Failed to load parts list', 'error');
            }
        },
        onPartNumberChange() {
            const selectedPart = this.parts.find(part => part.part_number === this.formData.partNumber);
            this.formData.partFamily = selectedPart?.part_name || '';
            this.originalPartFamily = selectedPart?.part_name || '';
        },
        clearPartNumber() {
            this.partNumberSearch = '';
            this.formData.partNumber = '';
            this.formData.partFamily = '';
            this.originalPartFamily = '';
            
            // Use nextTick to ensure the input is focused and dropdown opens
            this.$nextTick(() => {
                this.$refs.dropdownInput?.focus();
                this.openDropdown();
            });
        },
        checkForDuplicate() {
            // Only check for duplicates when both fields have values
            if (!this.formData.partNumber || !this.formData.machineNumber) {
                return;
            }
            
            // Trim and check for exact match
            const partNumberTrimmed = this.formData.partNumber.trim();
            const machineNumberTrimmed = this.formData.machineNumber.trim();
            
            if (!partNumberTrimmed || !machineNumberTrimmed) {
                return;
            }
            
            const duplicate = this.hasDuplicate;
            if (duplicate) {
                // Use a debounce mechanism to prevent toast spam
                if (this._duplicateToastTimeout) {
                    clearTimeout(this._duplicateToastTimeout);
                }
                
                this._duplicateToastTimeout = setTimeout(() => {
                    this.showToast(
                        `Warning: Record ID ${duplicate.id} already has this Part Number and Machine Number combination!`,
                        'warning'
                    );
                }, 500); // Wait 500ms after user stops typing
            }
        }
    },
    watch: {
        'formData.partNumber': function(newVal, oldVal) {
            // Sync partNumberSearch with formData.partNumber
            if (newVal !== this.partNumberSearch) {
                this.partNumberSearch = newVal;
            }
            this.onPartNumberChange();
            this.checkForDuplicate();
        },
        'formData.machineNumber': function(newVal, oldVal) {
            this.checkForDuplicate();
        },
        'partNumberSearch': function(newValue, oldValue) {
            // Update formData.partNumber when user types
            this.formData.partNumber = newValue;
            if (!newValue.trim()) {
                this.formData.partFamily = '';
            }
        }
    },
    mounted() {
        this.updateTime();
        setInterval(this.updateTime, 1000);
        this.loadRecords();
        this.loadParts();
    },
    beforeUnmount() {
        clearInterval(this.timer);
    }
}).mount('#app');