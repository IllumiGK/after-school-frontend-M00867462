const { createApp } = Vue;
const API_URL = "https://m00867462-after-school.onrender.com";

const myApp = createApp({
    data() {
        return {
            siteName: "BrightPath Learning",
            message: "Discover your next after-school lesson",
            location: "London.",
            sortAttribute: "subject",
            sortOrder: "ascending",
            cart: [],
            displayCart: false,
            customerName: "",
            customerPhone: "",
            orderConfirmed: false,
            searchTerm: "",
            searchResultIds: null,
            teachers: [],
            selectedTeacherId: null,
            isSubmitting: false,
            lessons: []
        };
    },
    computed: {
        totalLessons() {
            return this.lessons.length;
        },
        totalSpaces() {
            let spaces = 0;
            for (let i = 0; i < this.lessons.length; i++) {
                spaces += this.lessons[i].spaces;
            } 
            return spaces;
        },
        sortedLessons() {
            let lessonsCopy = [...this.lessons];

            if (this.searchResultIds !== null) {
                lessonsCopy = lessonsCopy.filter(lesson =>
                    this.searchResultIds.includes(lesson.id)
                );  
            }

            if (this.selectedTeacherId !== null) {
                const selectedTeacher = this.teachers.find(
                    teacher => teacher.id === this.selectedTeacherId
                );

                if (selectedTeacher) {
                    lessonsCopy = lessonsCopy.filter(
                        lesson => selectedTeacher.lessonIds.includes(lesson.id)
                    );
                }
            }

            if (this.sortAttribute === "subject") {
                if (this.sortOrder === "ascending") {
                    lessonsCopy.sort((a, b) => a.subject.localeCompare(b.subject));

                    
                }
                else {
                    lessonsCopy.sort((a, b) => b.subject.localeCompare(a.subject));
                }
            }
            else if (this.sortAttribute === "location") {
                if (this.sortOrder === "ascending") {
                    lessonsCopy.sort((a, b) => a.location.localeCompare(b.location));

                    
                }
                else {
                    lessonsCopy.sort((a, b) => b.location.localeCompare(a.location));
                }
            }
            else if (this.sortAttribute === "price") {
                if (this.sortOrder === "ascending") {
                    lessonsCopy.sort((a, b) => a.price - b.price);

                    
                }
                else {
                    lessonsCopy.sort((a, b) => b.price - a.price);
                }
            }
            else if (this.sortAttribute === "spaces") {
                if (this.sortOrder === "ascending") {
                    lessonsCopy.sort((a, b) => a.spaces - b.spaces);

                    
                }
                else {
                    lessonsCopy.sort((a, b) => b.spaces - a.spaces);
                }
            }

            return lessonsCopy;
        },
        cartLessons() {
            return this.lessons.filter(lesson => this.cart.includes(lesson.id));
        },
        cartTotal() {
            let total = 0;
            for (const lesson of this.cartLessons) {
                total += this.subTotal(lesson);
            }
            return total;
        },
        canCheckout() {
            return /^[A-Za-z]+$/.test(this.customerName) && /^[0-9]+$/.test(this.customerPhone) && this.cart.length > 0 && !this.isSubmitting;
        }
    },
    methods: {
        async fetchLessons() {
            try {
                const response = await fetch(API_URL + "/lessons");

                if (!response.ok) {
                    throw new Error("Failed to retrieve lessons");
                }

                this.lessons = await response.json();
            } catch (error) {
                console.error(error);
                alert("Unable to load lessons. Please refresh the page.");
            }
        },
        async fetchTeachers() {
            const response = await fetch(API_URL + "/teachers");
            this.teachers = await response.json();
        },
        async searchLessons() {
            const term = this.searchTerm.trim();

            if (term === "") {
                this.searchResultIds = null;
                return;
            }

            try {
                const response = await fetch(
                    API_URL + "/search?q=" + encodeURIComponent(term)
                );

                if (!response.ok) {
                    throw new Error("Search failed");
                }

                const results = await response.json();

                if (term !== this.searchTerm.trim()) {
                    return;
                }

                this.searchResultIds = [];

                for (const lesson of results) {
                    this.searchResultIds.push(lesson.id);
                }

            } catch (error) {
                console.error(error);
            }
        },
        addToCart(lesson) {
            if (lesson.spaces > 0) {
                this.cart.push(lesson.id);
                lesson.spaces--;
                orderConfirmed = false;
            }
        },
        removeFromCart(lesson) {
            const index = this.cart.indexOf(lesson.id);

            if (index > -1) {
                this.cart.splice(index, 1);
                lesson.spaces++;
            }
            
        },
        canAddToCart(lesson) {
            return lesson.spaces > 0;
        },
        canRemoveFromCart(lesson) {
            return this.cart.includes(lesson.id);
        },
        toggleCart() {
            this.displayCart = !this.displayCart;
        },
        quantityCheck(lesson) {
            return this.cart.filter(id => id === lesson.id).length;
        },
        subTotal(lesson) {
            return (this.quantityCheck(lesson)*lesson.price);
        },
        async placeOrder() {
            if (this.canCheckout) {
                this.isSubmitting = true;
                try {
                    const order = {
                        name: this.customerName,
                        phone: this.customerPhone,
                        lessons: [] 
                    };

                    for (const lesson of this.cartLessons) {
                        order.lessons.push({
                            lessonId: lesson.id,
                            spaces: this.quantityCheck(lesson)
                        });
                    }

                    const response = await fetch(API_URL + "/orders", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(order)
                    });

                    if (!response.ok) {
                        alert("Failed to create order.");
                        return;
                    }

                    for (const lesson of this.cartLessons) {
                        const updateResponse = await fetch(
                            API_URL + "/lessons/" + lesson.id,
                            {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    spaces: lesson.spaces
                                })
                            }
                        );

                        if (!updateResponse.ok) {
                            alert("Order saved, but availability update failed.");
                            return;
                        }
                    }

                    this.orderConfirmed = true;
                    this.cart = [];
                    this.customerName = "";
                    this.customerPhone = "";
                }
                catch (error) {
                    console.error(error);
                    alert("Checkout could not be completed. Check before retrying.");
                }
                finally {
                    this.isSubmitting = false;
                }
            }
        },
        
    },
    created() {
        this.fetchLessons();
        this.fetchTeachers();
    },

});

myApp.mount("#app");