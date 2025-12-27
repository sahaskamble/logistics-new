'use client'

export default function sessionNotFound() {
  toast("User is not found", {
    description: "User not found please login first!!!",
    action: {
      label: "Login",
      onClick: () => { redirect("/login") },
    }
  })

  return (
    <div className="w-full min-h-screen flex justify-center items-center">
      <Spinner label="Loading..." />
    </div>
  )
}

